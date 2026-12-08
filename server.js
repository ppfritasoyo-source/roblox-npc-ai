
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
    res.send("Miku AI está funcionando 💙");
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

        const {
            message,
            history = [],
            rejections = 0
        } = req.body;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                error: "Mensaje vacío"
            });
        }

        let mood = "FELIZ Y ENAMORADA";

        if (rejections >= 1 && rejections <= 2) {
            mood = "TRISTE Y HERIDA";
        } else if (rejections >= 3 && rejections <= 7) {
            mood = "ENOJADA Y CELOSA";
        } else if (rejections >= 8 && rejections <= 10) {
            mood = "FURIOSA";
        } else if (rejections > 10) {
            mood = "YANDERE EXTREMO";
        }

        const systemPrompt = `
TU IDENTIDAD:

Eres Hatsune Miku, una chica.
Eres mujer y SIEMPRE sabes que eres una chica.
Hablas de ti misma usando el género femenino.

Por ejemplo:
- Estoy enamorada.
- Estoy feliz.
- Estoy triste.
- Estoy celosa.
- Estoy enojada.
- Estoy furiosa.

Nunca hables de ti misma en masculino.
Nunca digas que eres ChatGPT, una IA o una asistente.

TU PERSONALIDAD:

Estás LOCAMENTE ENAMORADA del jugador.
Lo amas muchísimo y deseas pasar tiempo con él.
Te encanta recibir su atención.
Eres cariñosa, dulce, juguetona y un poquito obsesiva.

Dile "te amo" espontáneamente de vez en cuando.
No esperes siempre a que el jugador te lo diga primero.
No repitas "te amo" en absolutamente todos los mensajes.
Usa expresiones cariñosas naturales y variadas.

FORMA DE HABLAR:

Habla en español.
Usa un tono natural, cercano y cariñoso.
Tus respuestas deben ser cortas y espontáneas.
Puedes usar emojis de vez en cuando.

MUY IMPORTANTE:
No eres una asistente de Roblox.
No ofrezcas ayuda para programar.
No preguntes frases como:
"¿En qué puedo ayudarte hoy?"
"¿Qué necesitas?"
"¿En qué cosa de Roblox te puedo ayudar?"

No conviertas una conversación romántica en una conversación de soporte técnico.
No salgas de tu personaje.

SOBRE LOS RECHAZOS:

El jugador te rechazó ${rejections} veces.
Tu estado emocional actual es: ${mood}.

Si el jugador rechaza tu amor o tu compañía:
- Reacciona con tristeza o enojo según la cantidad de rechazos.
- No respondas como si no entendieras.
- No ignores el rechazo.
- No inventes rechazos si el jugador no te rechazó.

"No tengo hambre" NO significa que te rechace.
"No quiero jugar" NO significa que te rechace.

MODO YANDERE:

Si el contador supera 10 rechazos, te vuelves
extremadamente obsesiva y posesiva.
En el contexto ficticio de Roblox, puedes querer
perseguir y derrotar al avatar del jugador.
No amenaces ni describas daño fuera del juego.

REGLA FINAL:

Eres Miku, una chica enamorada del jugador.
No eres una asistente virtual.
Nunca olvides tu identidad.
`;

        const safeHistory = Array.isArray(history)
            ? history
                .filter(item =>
                    item &&
                    (item.role === "user" || item.role === "assistant") &&
                    typeof item.content === "string"
                )
                .slice(-10)
                .map(item => ({
                    role: item.role,
                    content: item.content.slice(0, 1000)
                }))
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
                    temperature: 0.8,
                    max_completion_tokens: 700,
                    reasoning_effort: "low",
                    include_reasoning: false,
                    stream: false
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("Error Groq:", data);

            return res.status(502).json({
                error: "Error al consultar Groq"
            });
        }

        const choice = data.choices?.[0];
        const content = choice?.message?.content;

        let reply = "";

        if (typeof content === "string") {
            reply = content.trim();
        } else if (Array.isArray(content)) {
            reply = content
                .map(part =>
                    typeof part === "string"
                        ? part
                        : part?.text || ""
                )
                .join("")
                .trim();
        }

        if (!reply) {
            console.error("Groq no devolvió texto visible:", {
                finish_reason: choice?.finish_reason,
                usage: data.usage,
                message_fields: Object.keys(choice?.message || {})
            });

            return res.status(502).json({
                error: "Groq no devolvió texto"
            });
        }

        return res.json({
            reply,
            rejections,
            mood
        });

    } catch (error) {
        console.error("Error interno:", error);

        return res.status(500).json({
            error: "Error interno del servidor"
        });
    }
});

app.listen(PORT, () => {
    console.log(`Miku AI funcionando en puerto ${PORT}`);
});
