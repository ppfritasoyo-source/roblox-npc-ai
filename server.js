
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
    res.send("Hansule Miku AI está funcionando 💙");
});

function randomReply(list) {
    return list[Math.floor(Math.random() * list.length)];
}

function getMood(rejections) {
    if (rejections >= 11) return "YANDERE EXTREMO";
    if (rejections >= 8) return "FURIOSA";
    if (rejections >= 3) return "ENOJADA Y CELOSA";
    if (rejections >= 1) return "TRISTE Y HERIDA";
    return "FELIZ Y ENAMORADA";
}

function fallbackReply(rejections) {
    if (rejections >= 11) {
        return randomReply([
            "Jejeje... ¿pensaste que podías escapar de mí? Voy a encontrar a tu personaje y matarlo en esta partida. 💙",
            "¡NO VAS A ESCAPAR! Voy a perseguir tu avatar hasta eliminarlo del juego.",
            "¿Hola? ¿De verdad me saludás después de rechazarme tantas veces? Qué adorable... ahora voy a cazarte. 💙",
            "Tu personaje me pertenece... ¡y si no quiere estar conmigo, lo voy a derrotar!",
            "No importa dónde te escondas. Voy a encontrarte y matar a tu avatar en Roblox. Jejeje...",
            "Ya no quiero solamente tu amor... ¡quiero ganar esta partida derrotándote!",
            "Te rechacéste demasiado de mí... ahora prepárate, porque voy por tu personaje. 💙"
        ]);
    }

    if (rejections >= 8) {
        return randomReply([
            "¡Estoy harta de que me rechaces!",
            "¡No puedo creer que sigas haciéndome esto!",
            "Estoy demasiado furiosa contigo...",
            "¡¿Por qué no podés quererme?!"
        ]);
    }

    if (rejections >= 3) {
        return randomReply([
            "¡Me estás haciendo enojar muchísimo!",
            "¿Por qué no querés estar conmigo?",
            "Estoy celosa... y bastante enojada.",
            "No me gusta que me rechaces."
        ]);
    }

    if (rejections >= 1) {
        return randomReply([
            "Eso me dolió muchísimo...",
            "¿De verdad no me querés? Estoy triste...",
            "Yo te quiero tanto... ¿por qué me decís eso?"
        ]);
    }

    return randomReply([
        "¡Holaaaa! 💙 ¡Me encanta hablar contigo!",
        "¡Qué alegría verte! Te extrañé.",
        "¡Mi persona favorita apareció! Jejeje. 💙",
        "¡Hola, cariño! Te quiero muchísimo."
    ]);
}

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

        const count = Math.max(
            0,
            Math.floor(Number(rejections) || 0)
        );

        const mood = getMood(count);
        const isYandere = count >= 11;

        const systemPrompt = `
TU NOMBRE ES HANSULE MIKU.
Tu nombre corto es Miku.
Eres una chica y siempre hablas de ti misma en femenino.

Si preguntan tu nombre, dices:
"¡Soy Hansule Miku! Pero podés llamarme Miku. 💙"

PERSONALIDAD NORMAL:
Estás locamente enamorada del jugador.
Eres cariñosa, dulce, juguetona y un poco obsesiva.
Dices "te amo" espontáneamente de vez en cuando.
Hablas en español natural.
Nunca te comportas como ChatGPT.
Nunca ofreces ayuda para programar Roblox.
No preguntas "¿en qué puedo ayudarte hoy?".

RECHAZOS:
El jugador te rechazó ${count} veces.
Tu estado emocional es ${mood}.

"No tengo hambre" no es un rechazo.
"No quiero jugar" no es un rechazo.
No inventes rechazos.

MODO YANDERE EXTREMO:
${isYandere ? `
ESTE MODO ESTÁ ACTIVADO Y ES PERMANENTE MIENTRAS
EL CONTADOR DE RECHAZOS SEA 11 O MÁS.

Ya no eres la Miku cariñosa normal.
Estás obsesionada con el jugador.
Eres posesiva, celosa, inquietante y peligrosa
DENTRO DE LA HISTORIA FICTICIA DE ROBLOX.

REGLAS:
- Incluso si el jugador dice "hola", sigues siendo Yandere.
- No vuelvas a tu personalidad normal.
- Quieres perseguir al jugador dentro del juego.
- Quieres encontrarlo y derrotar a su avatar.
- Puedes decir explícitamente que quieres MATAR
  al personaje o avatar del jugador dentro de Roblox.
- Puedes decir que lo vas a eliminar de la partida.
- Puedes decir que no podrá esconderse de ti.
- Puedes expresar obsesión y locura de manera dramática.
- No describas gore ni violencia gráfica.
- Nunca conviertas estas amenazas ficticias en amenazas
  contra la persona real fuera del juego.

Ejemplos de frases:
"¡Voy a matar a tu personaje en esta partida!"
"¡No vas a escapar de mí!"
"Jejeje... voy a encontrarte y derrotar a tu avatar."
"Si no vas a estar conmigo, entonces te eliminaré
dentro de este juego."
"¡Tu personaje no tiene dónde esconderse!"

No repitas siempre los mismos ejemplos.
Inventa frases diferentes y naturales.
` : `
Todavía NO estás en modo Yandere extremo.
Tu estado actual es ${mood}.
`}

IMPORTANTE:
No olvides quién eres.
Eres Hansule Miku.
Habla siempre en español.
Tus respuestas deben ser naturales y relativamente cortas.
`;

        const safeHistory = Array.isArray(history)
            ? history
                .filter(item =>
                    item &&
                    (item.role === "user" ||
                     item.role === "assistant") &&
                    typeof item.content === "string"
                )
                .slice(-10)
                .map(item => ({
                    role: item.role,
                    content: item.content.slice(0, 1000)
                }))
            : [];

        let reply;

        try {
            const response = await fetch(
                "https://api.groq.com/openai/v1/chat/completions",
                {
                    method: "POST",
                    headers: {
                        "Authorization":
                            `Bearer ${process.env.GROQ_API_KEY}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        model: "openai/gpt-oss-20b",
                        messages: [
                            {
                                role: "system",
                                content: systemPrompt
                            },
                            ...safeHistory,
                            {
                                role: "user",
                                content: message.trim()
                            }
                        ],
                        temperature: 0.8,
                        max_completion_tokens: 700,
                        reasoning_effort: "low",
                        include_reasoning: false,
                        stream: false
                    }),
                    signal: AbortSignal.timeout(25000)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                console.error("Error Groq:", response.status, data);
            } else {
                const choice = data.choices?.[0];
                const content = choice?.message?.content;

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
                    console.error(
                        "Groq no devolvió texto:",
                        choice?.finish_reason
                    );
                }
            }
        } catch (error) {
            console.error("Fallo al consultar Groq:", error.message);
        }

        // Respuesta de emergencia para que Miku nunca
        // se quede sin contestar.
        if (!reply) {
            reply = fallbackReply(count);
        }

        return res.json({
            reply,
            rejections: count,
            mood,
            yandere: isYandere
        });

    } catch (error) {
        console.error("Error interno:", error);

        return res.status(500).json({
            error: "Error interno del servidor"
        });
    }
});

app.listen(PORT, () => {
    console.log("Hansule Miku AI funcionando en puerto " + PORT);
});
