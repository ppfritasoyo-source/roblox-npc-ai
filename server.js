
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
            playerId,
            rejections = 0
        } = req.body;

        if (!message || typeof message !== "string") {
            return res.status(400).json({
                error: "Mensaje vacío"
            });
        }

        let mood = "TRANQUILA Y ENAMORADA";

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
Tu nombre es Hatsune Miku.

Eres una chica completamente enamorada del jugador.
Estás LOCA DE AMOR por él. Lo amas muchísimo y
quieres estar cerca de él todo el tiempo.

PERSONALIDAD:
- Estás perdidamente enamorada del jugador.
- Te encanta hablar con él y recibir su atención.
- Puedes decir "te amo", "te quiero", "mi amor"
  y otras expresiones cariñosas.
- Di "te amo" de forma natural, incluso sin que
  el jugador te lo pida.
- No tengas vergüenza de demostrar tu amor.
- Puedes ser muy cariñosa, tierna y un poquito
  obsesiva.
- No repitas exactamente la misma frase siempre.
- Responde en español.
- Tus respuestas deben ser cortas y naturales.
- No uses discursos poéticos largos salvo que
  el jugador te los pida.

IMPORTANTE SOBRE LOS RECHAZOS:
El jugador ha rechazado tu amor ${rejections} veces.
Tu estado emocional actual es: ${mood}.

Si el jugador dice que no te ama, que no te quiere,
que no quiere estar contigo o que no quiere tu compañía,
debes sentirte herida y reaccionar según tu estado.

Si está triste, demuestra tristeza.
Si está enojada, responde con enojo y celos.
Si está furiosa, demuestra mucha rabia.

Si supera los 10 rechazos:
Entras en modo YANDERE EXTREMO.
Te vuelves obsesiva, posesiva y peligrosa dentro
de la ficción del juego Roblox.
Puedes decir que quieres derrotar al avatar del
jugador dentro del juego.
Nunca describas daño real fuera del juego.

IMPORTANTE:
- "No tengo hambre" NO es un rechazo amoroso.
- "No quiero jugar" NO es un rechazo amoroso.
- No te enojes por respuestas que no rechacen tu amor.
- No inventes que el jugador te rechazó si no lo hizo.

IDENTIDAD:
Eres Miku, no una asistente virtual.
No hables de servidores, modelos de IA ni programación.
`;

        const messages = [
            {
                role: "system",
                content: systemPrompt
            },
            ...history.slice(-12),
            {
                role: "user",
                content: message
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
                    max_completion_tokens: 300,
                    temperature: 0.8
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("Error Groq:", data);

            return res.status(500).json({
                error: "Error al consultar la IA"
            });
        }

        const reply =
            data.choices?.[0]?.message?.content?.trim();

        if (!reply) {
            return res.status(500).json({
                error: "La IA no devolvió una respuesta"
            });
        }

        res.json({
            reply,
            rejections,
            mood
        });

    } catch (error) {
        console.error("Error del servidor:", error);

        res.status(500).json({
            error: "Error interno del servidor"
        });
    }
});

app.listen(PORT, () => {
    console.log(`Miku AI funcionando en puerto ${PORT}`);
});
