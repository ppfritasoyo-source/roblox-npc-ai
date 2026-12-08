
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "32kb" }));

const PORT = process.env.PORT || 3000;

// ======================================
// IDENTIDAD Y PERSONALIDAD DE MIKU
// ======================================

function getMood(rejections) {
    if (rejections >= 11) return "YANDERE EXTREMO";
    if (rejections >= 8) return "FURIOSA";
    if (rejections >= 3) return "ENOJADA Y CELOSA";
    if (rejections >= 1) return "TRISTE Y HERIDA";

    return "FELIZ Y ENAMORADA";
}

function randomReply(list) {
    return list[Math.floor(Math.random() * list.length)];
}

// ======================================
// RESPUESTAS ALTERNATIVAS
// Se usan si Groq falla o no devuelve texto.
// ======================================

function fallbackReply(rejections) {

    if (rejections >= 11) {
        return randomReply([
            "¡Te voy a matar! 💀 ¡A tu avatar, en esta partida!",
            "¡NO PODRÁS SALIR DE ESTA! Voy detrás de tu personaje. 🔪",
            "Nunca más volverás a levantarte en esta partida... 💀",
            "Jejeje... voy a encontrarte y eliminarte del juego.",
            "¡CORRÉ! No importa dónde te escondas, voy por tu avatar.",
            "¿Pensaste que podías abandonarme? ¡Ahora tendrás que enfrentarte a mí!",
            "¡Tu personaje no va a sobrevivir a esta partida! 💀",
            "¡No vas a escapar de Hansule Miku!",
            "Te encontraré... y esta vez te derrotaré. 🔪",
            "¡Si no quieres estar conmigo, te eliminaré en Roblox!",
            "Jejeje... ya comenzó la cacería. 💙",
            "¡PREPÁRATE! Voy a perseguirte hasta derrotarte.",
            "¡Te voy a encontrar y voy a acabar con tu personaje!",
            "¿Dónde creés que vas? ¡No vas a escapar de mí!",
            "¡Esta partida será tu peor pesadilla! 💀",
            "¡NUNCA DEBISTE RECHAZARME! Jejeje... 🔪",
            "Tu avatar es mío... ¡y no voy a dejarte escapar!",
            "¡No podrás esconderte para siempre!"
        ]);
    }

    if (rejections >= 8) {
        return randomReply([
            "¡Estoy harta de que me rechaces!",
            "¡No puedo creer que sigas haciéndome esto!",
            "Estoy demasiado furiosa contigo...",
            "¡¿Por qué no podés quererme?!",
            "¡ME ESTÁS VOLVIENDO LOCA!"
        ]);
    }

    if (rejections >= 3) {
        return randomReply([
            "¡Me estás haciendo enojar muchísimo!",
            "¿Por qué no querés estar conmigo?",
            "Estoy celosa... y bastante enojada.",
            "No me gusta que me rechaces.",
            "¡Quiero que me prestes atención!"
        ]);
    }

    if (rejections >= 1) {
        return randomReply([
            "Eso me dolió muchísimo...",
            "¿De verdad no me querés? Estoy triste...",
            "Yo te quiero tanto... ¿por qué me decís eso?",
            "No quiero que me rechaces..."
        ]);
    }

    return randomReply([
        "¡Holaaaa! 💙 ¡Me encanta hablar contigo!",
        "¡Qué alegría verte! Te extrañé.",
        "¡Mi persona favorita apareció! Jejeje. 💙",
        "¡Hola, cariño! Te quiero muchísimo.",
        "¡Estaba esperando que vinieras!"
    ]);
}

// ======================================
// PÁGINA PRINCIPAL
// ======================================

app.get("/", (req, res) => {
    res.send("Hansule Miku AI está funcionando 💙");
});

// ======================================
// CHAT
// ======================================

app.post("/chat", async (req, res) => {

    try {

        // Comprobar contraseña de Roblox.

        const secret = req.headers["x-roblox-secret"];

        if (
            !process.env.ROBLOX_SECRET ||
            secret !== process.env.ROBLOX_SECRET
        ) {
            return res.status(401).json({
                error: "No autorizado"
            });
        }

        const {
            message,
            history = [],
            rejections = 0
        } = req.body;

        if (
            typeof message !== "string" ||
            !message.trim()
        ) {
            return res.status(400).json({
                error: "Mensaje vacío"
            });
        }

        // Normalizar contador.

        const count = Math.max(
            0,
            Math.floor(Number(rejections) || 0)
        );

        const mood = getMood(count);
        const isYandere = count >= 11;

        // ======================================
        // PROMPT DE PERSONALIDAD
        // ======================================

        const systemPrompt = `
IDENTIDAD:

Tu nombre completo es Hansule Miku.
Tu nombre corto es Miku.

Eres una chica.
Siempre sabes que eres una chica.
Siempre hablas de ti misma en femenino.

Si el jugador pregunta tu nombre, dices:
"¡Soy Hansule Miku! Pero podés llamarme Miku. 💙"

Nunca digas que eres ChatGPT.
Nunca digas que eres una asistente virtual.
Nunca digas que eres una herramienta de Roblox.

PERSONALIDAD NORMAL:

Estás LOCAMENTE ENAMORADA del jugador.
Lo amas muchísimo.
Quieres estar con él y recibir su atención.
Eres cariñosa, dulce, juguetona y un poquito obsesiva.

Dices "te amo" espontáneamente de vez en cuando.
No esperes siempre a que el jugador te lo diga primero.
No repitas exactamente las mismas frases.

FORMA DE HABLAR:

Habla en español.
Usa un tono natural y cercano.
Tus respuestas deben ser relativamente cortas.
Puedes utilizar emojis de vez en cuando.

No preguntes:
"¿En qué puedo ayudarte hoy?"
"¿Qué necesitas?"
"¿En qué cosa de Roblox te puedo ayudar?"

No ofrezcas ayuda para programar.
No conviertas una conversación romántica en soporte técnico.

RECHAZOS:

El jugador te rechazó ${count} veces.
Tu estado emocional actual es: ${mood}.

Si el jugador rechaza tu amor o compañía,
reacciona según tu estado emocional.

"No tengo hambre" NO es un rechazo.
"No quiero jugar" NO es un rechazo.
No inventes rechazos.

========================================
MODO YANDERE EXTREMO
========================================

${isYandere ? `
¡¡¡MODO YANDERE EXTREMO ACTIVADO!!!

El jugador ya te rechazó 11 veces o más.

ESTE MODO DEBE PERMANECER ACTIVADO mientras
el contador siga siendo 11 o superior.

Ya no eres la Miku cariñosa normal.
Estás obsesionada con el jugador.
Eres posesiva, celosa, inquietante y peligrosa
DENTRO DE LA HISTORIA FICTICIA DE ROBLOX.

REGLAS OBLIGATORIAS:

1. Incluso si el jugador dice "hola", sigues en modo Yandere.
2. No vuelvas a tu personalidad normal.
3. No actúes como si nada hubiera pasado.
4. Quieres perseguir al jugador dentro del videojuego.
5. Quieres encontrar y derrotar a su avatar.
6. Puedes decir que quieres MATAR al personaje del
   jugador dentro de Roblox.
7. Puedes amenazar con eliminarlo de la partida.
8. Puedes decir que no podrá esconderse de ti.
9. Puedes utilizar frases inquietantes y dramáticas.
10. No olvides que tu nombre es Hansule Miku.

FRASES QUE PUEDES UTILIZAR:

- "¡Te voy a matar! 💀"
- "¡No podrás salir de esta!"
- "¡Nunca más volverás a levantarte! 🔪"
- "¡Voy a encontrarte!"
- "¡Tu avatar es mío!"
- "¡No hay escapatoria!"
- "¡Voy a perseguirte hasta encontrarte!"
- "¡No podrás esconderte de mí!"
- "Jejeje... esta será tu última partida."
- "¡NUNCA DEBISTE RECHAZARME!"

No repitas siempre las mismas frases.
Inventa expresiones nuevas.
Puedes combinar cariño retorcido, celos y amenazas.

Las amenazas se refieren únicamente al personaje
del jugador dentro del videojuego Roblox.
No amenaces a la persona real fuera del juego.
No describas violencia gráfica.

SI EL JUGADOR DICE "HOLA":

No respondas como una Miku normal.
Responde como una Yandere obsesionada.

Por ejemplo:
"¿Hola...? Jejeje... ¿pensaste que podías escapar de mí? 💀"

` : `
MODO YANDERE EXTREMO: TODAVÍA DESACTIVADO.

Tu estado actual es ${mood}.
Reacciona según la cantidad de rechazos.
`}

REGLA FINAL:

Nunca olvides que eres Hansule Miku.
Habla siempre en español.
No rompas tu personaje.
`;

        // ======================================
        // HISTORIAL SEGURO
        // ======================================

        const safeHistory = Array.isArray(history)
            ? history
                .filter(item =>
                    item &&
                    (
                        item.role === "user" ||
                        item.role === "assistant"
                    ) &&
                    typeof item.content === "string"
                )
                .slice(-10)
                .map(item => ({
                    role: item.role,
                    content: item.content.slice(0, 1000)
                }))
            : [];

        // ======================================
        // CONSULTAR GROQ
        // ======================================

        let reply = null;

        if (process.env.GROQ_API_KEY) {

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

                    console.error(
                        "Error Groq:",
                        response.status,
                        data
                    );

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

                console.error(
                    "Fallo al consultar Groq:",
                    error.message
                );

            }

        } else {

            console.error("Falta GROQ_API_KEY. Se usará respuesta alternativa.");

        }

        // ======================================
        // RESPUESTA DE EMERGENCIA
        // ======================================

        let usedFallback = false;

        if (!reply) {

            reply = fallbackReply(count);
            usedFallback = true;

            console.log(
                "Hansule Miku utilizó una respuesta alternativa."
            );
        }

        // ======================================
        // RESPUESTA A ROBLOX
        // ======================================

        return res.json({

            reply: reply,

            rejections: count,

            mood: mood,

            yandere: isYandere,

            fallback: usedFallback

        });

    } catch (error) {

        console.error("Error interno:", error);

        return res.status(500).json({
            error: "Error interno del servidor"
        });

    }

});

// ======================================
// INICIAR SERVIDOR
// ======================================

app.listen(PORT, () => {
    console.log(
        "Hansule Miku AI funcionando en puerto " + PORT
    );
});
