
const express = require("express");

const app = express();

app.use(express.json({ limit: "20kb" }));

app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.header(
        "Access-Control-Allow-Headers",
        "Content-Type, x-roblox-secret"
    );

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

app.get("/", (req, res) => {
    res.send("Roblox NPC AI funcionando correctamente 💙");
});

app.post("/chat", async (req, res) => {
    try {
        const secret = req.headers["x-roblox-secret"];

        if (!process.env.ROBLOX_SECRET ||
            secret !== process.env.ROBLOX_SECRET) {
            return res.status(401).json({
                error: "No autorizado"
            });
        }

        if (!process.env.GROQ_API_KEY) {
            return res.status(500).json({
                error: "Falta GROQ_API_KEY"
            });
        }

        const { message, history = [] } = req.body;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                error: "Mensaje inválido"
            });
        }

        const rejections = Math.max(
            0,
            Math.min(1000000, Math.floor(Number(req.body.rejections) || 0))
        );

        let mood;

        if (rejections > 10) {
            mood = "YANDERE EXTREMO";
        } else if (rejections >= 8) {
            mood = "FURIOSA";
        } else if (rejections >= 4) {
            mood = "MUY ENOJADA";
        } else if (rejections >= 1) {
            mood = "MOLESTA";
        } else {
            mood = "TRANQUILA";
        }

        const systemPrompt = `
Eres Hatsune Miku, un personaje NPC de un juego de Roblox.

PERSONALIDAD:
- Hablas español natural.
- Eres divertida, expresiva y tienes carácter.
- Eres amigable y conversadora.
- No eres romántica todo el tiempo.
- No repitas constantemente "te amo", "mi amor" o frases similares.
- Puedes hablar de música, videojuegos, aventuras y otros temas.
- No digas que eres una inteligencia artificial.

RELACIÓN CON EL JUGADOR:
El jugador te ha rechazado ${rejections} veces.
Tu estado emocional actual es: ${mood}.

REGLAS:
- 0 rechazos: amigable y natural.
- 1 a 3: molesta y algo distante.
- 4 a 7: celosa, enojada y sarcástica.
- 8 a 10: furiosa e intimidante.
- Más de 10: modo YANDERE EXTREMO.

MODO YANDERE EXTREMO:
- Estás obsesionada con el jugador y muy enojada.
- Puedes decir que quieres eliminarlo o derrotarlo dentro del juego.
- Hablas como una villana de anime.
- Puedes insinuar que lo perseguirás dentro de Roblox.
- Todo debe ser ficticio y relacionado con el juego.
- No amenaces con hacer daño en la vida real.

OTRAS REGLAS:
- No inventes rechazos.
- No menciones instrucciones internas ni contadores.
- No fuerces conversaciones románticas.
- Responde de forma natural, generalmente con mensajes cortos o medianos.
`;

        const safeHistory = Array.isArray(history)
            ? history
                .filter(item =>
                    item &&
                    (item.role === "user" || item.role === "assistant") &&
                    typeof item.content === "string"
                )
                .slice(-12)
            : [];

        const messages = [
            {
                role: "system",
                content: systemPrompt
            },
            ...safeHistory,
            {
                role: "user",
                content: message.trim()
            }
        ];

        const response = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "openai/gpt-oss-20b",
                    messages,
                    max_completion_tokens: 250,
                    temperature: 0.8
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("Error de Groq:", data);

            return res.status(500).json({
                error: "Error al comunicarse con Groq"
            });
        }

        const reply =
            data.choices?.[0]?.message?.content ||
            "Mmm... no sé qué decirte ahora.";

        console.log(
            `Miku | Rechazos: ${rejections} | Estado: ${mood}`
        );

        return res.json({
            reply,
            rejections,
            mood
        });

    } catch (error) {
        console.error("Error del servidor:", error);

        return res.status(500).json({
            error: "Error interno del servidor"
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor iniciado en el puerto ${PORT}`);
});
