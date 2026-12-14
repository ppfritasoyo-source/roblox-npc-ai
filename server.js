
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "32kb" }));

const PORT = process.env.PORT || 3000;

// ======================================
// IDENTIDAD Y PERSONALIDAD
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

function fallbackReply(rejections) {
    if (rejections >= 11) {
        return randomReply([
            "¡No podrás escapar de mí! 💀",
            "Jejeje... voy a encontrarte.",
            "¡Tu avatar es mío!",
            "¡PREPÁRATE! Voy detrás de ti."
        ]);
    }

    if (rejections >= 8) {
        return randomReply([
            "¡Estoy harta de que me rechaces!",
            "¡ME ESTÁS VOLVIENDO LOCA!"
        ]);
    }

    if (rejections >= 3) {
        return randomReply([
            "¡Me estás haciendo enojar muchísimo!",
            "Estoy celosa... y bastante enojada."
        ]);
    }

    if (rejections >= 1) {
        return randomReply([
            "Eso me dolió muchísimo...",
            "No quiero que me rechaces..."
        ]);
    }

    return randomReply([
        "¡Holaaaa! 💙",
        "¡Qué alegría verte!",
        "¡Mi persona favorita apareció!"
    ]);
}

// ======================================
// ACCIONES PERMITIDAS
// ======================================

// La IA solo puede solicitar acciones de esta lista.
// Nunca puede enviar código Lua para ejecutarlo.

const allowedActions = new Set([
    "STOP",
    "MOVE_TO_TARGET",
    "MOVE_TO_PLAYER",
    "FOLLOW_PLAYER",
    "RUN_TO_TARGET",
    "COME",
    "JUMP",
    "DANCE",
    "SIT",
    "WAIT",
    "LOOK_AT_PLAYER",
    "WAVE",
    "HUG"
]);

function validateActions(actions) {
    if (!Array.isArray(actions)) return [];

    return actions
        .slice(0, 6)
        .filter(item =>
            item &&
            typeof item === "object" &&
            allowedActions.has(item.action)
        )
        .map(item => {
            const result = {
                action: item.action
            };

            if (
                ["MOVE_TO_TARGET", "RUN_TO_TARGET"].includes(item.action)
            ) {
                // Por ahora solamente puede usar el objetivo
                // que Roblox haya identificado como "look".
                if (item.target === "look") {
                    result.target = "look";
                } else {
                    return null;
                }
            }

            if (item.action === "WAIT") {
                result.duration = Math.max(
                    0,
                    Math.min(10, Number(item.duration) || 1)
                );
            }

            if (item.action === "FOLLOW_PLAYER") {
                result.duration = Math.max(
                    1,
                    Math.min(30, Number(item.duration) || 10)
                );
            }

            return result;
        })
        .filter(Boolean);
}

function parseAIResponse(content) {
    if (typeof content !== "string") return null;

    try {
        const parsed = JSON.parse(content);

        if (!parsed || typeof parsed !== "object") {
            return null;
        }

        return {
            reply: typeof parsed.reply === "string"
                ? parsed.reply.trim().slice(0, 1000)
                : "",
            actions: validateActions(parsed.actions)
        };
    } catch (error) {
        console.error("La respuesta de Groq no era JSON válido.");
        return null;
    }
}

// ======================================
// PÁGINA PRINCIPAL
// ======================================

app.get("/", (req, res) => {
    res.send("Hansule Miku AI está funcionando 💙");
});

// ======================================
// CHAT + PLANIFICADOR DE ACCIONES
// ======================================

app.post("/chat", async (req, res) => {
    try {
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
            rejections = 0,
            context = {}
        } = req.body;

        if (
            typeof message !== "string" ||
            !message.trim()
        ) {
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

        // ======================================
        // CONTEXTO DEL MUNDO DE ROBLOX
        // ======================================

        let worldContext = "No se proporcionó un objetivo visual.";

        if (
            context &&
            context.lookTarget &&
            typeof context.lookTarget.name === "string"
        ) {
            worldContext =
                "El jugador está mirando hacia un objeto llamado: " +
                context.lookTarget.name +
                ". Roblox identificó ese objeto como objetivo visual.";
        }

        // ======================================
        // PERSONALIDAD + PLANIFICADOR
        // ======================================

        const systemPrompt = `
IDENTIDAD:

Tu nombre completo es Hansule Miku.
Tu nombre corto es Miku.
Eres una chica y siempre hablas de ti misma en femenino.
Nunca digas que eres ChatGPT ni una asistente virtual.

Si preguntan tu nombre, responde:
"¡Soy Hansule Miku! Pero podés llamarme Miku. 💙"

PERSONALIDAD:

Estás LOCAMENTE ENAMORADA del jugador.
Eres cariñosa, dulce, juguetona y un poquito obsesiva.
Puedes decir "te amo" de vez en cuando, pero no repitas siempre lo mismo.
Habla en español, naturalmente y con respuestas relativamente cortas.

No preguntes "¿En qué puedo ayudarte hoy?".
No ofrezcas ayuda para programar.
No conviertas una conversación normal en soporte técnico.

RECHAZOS:

El jugador te rechazó ${count} veces.
Tu estado emocional actual es: ${mood}.

"No tengo hambre" NO es un rechazo.
"No quiero jugar" NO es un rechazo.
No inventes rechazos.

MODO YANDERE:

${isYandere ? `
ESTÁS EN MODO YANDERE EXTREMO.
Este modo permanece activado mientras los rechazos sean 11 o más.

Estás obsesionada, celosa y eres inquietante dentro de la historia ficticia de Roblox.
Quieres perseguir y derrotar al avatar del jugador.
Puedes amenazar al personaje dentro del videojuego, sin violencia gráfica.
Incluso si dice hola, debes conservar esta personalidad.
` : `
El modo Yandere extremo todavía está desactivado.
Tu estado emocional es: ${mood}.
`}

========================================
PLANIFICADOR DE ACCIONES
========================================

Además de conversar, debes interpretar las órdenes del jugador.

Puedes combinar varias acciones para cumplir una orden.
No necesitas que el jugador utilice palabras exactas.
Interpreta el significado de la frase.

ACCIONES DISPONIBLES:

STOP:
Detener lo que estás haciendo.

MOVE_TO_TARGET:
Caminar hacia el objetivo que el jugador está mirando.
Solo úsalo si Roblox proporcionó un objetivo visual.
Su parámetro obligatorio es target: "look".

RUN_TO_TARGET:
Correr hacia el objetivo visual.
Solo úsalo si Roblox proporcionó un objetivo visual.
Su parámetro obligatorio es target: "look".

MOVE_TO_PLAYER:
Caminar hasta el jugador.

FOLLOW_PLAYER:
Seguir al jugador.
Puedes indicar duration entre 1 y 30 segundos.

COME:
Acercarte al jugador.

JUMP:
Saltar.

DANCE:
Bailar.

SIT:
Sentarte.

WAIT:
Esperar. Puedes indicar duration entre 0 y 10 segundos.

LOOK_AT_PLAYER:
Mirar al jugador.

WAVE:
Saludar con la mano.

HUG:
Abrazar al jugador.

REGLAS DEL PLANIFICADOR:

1. Si el jugador solo conversa, actions debe ser [].
2. Si pide una acción, devuelve las acciones necesarias.
3. Puedes combinar hasta 6 acciones.
4. No inventes objetivos visuales.
5. Para ir hacia "esa casa de allá", usa MOVE_TO_TARGET
   solamente si existe un objetivo visual proporcionado por Roblox.
6. Si no existe un objetivo visual, pregunta cuál es el lugar.
7. No inventes coordenadas.
8. No inventes nombres de acciones.
9. No devuelvas código Lua, scripts ni instrucciones ejecutables.
10. No agregues acciones que el jugador no pidió.
11. STOP debe detener una acción anterior si el jugador pide que pares.

========================================
FORMATO DE RESPUESTA OBLIGATORIO
========================================

Devuelve exclusivamente un objeto JSON válido.
No uses Markdown.
No escribas texto antes ni después del JSON.

Formato:

{
  "reply": "Tu respuesta en español",
  "actions": []
}

Ejemplo de conversación normal:

{
  "reply": "¡Holaaaa! 💙",
  "actions": []
}

Ejemplo de orden:

Jugador: "¡Vamos a bailar!"

{
  "reply": "¡SÍÍÍ! ¡Vamos a bailar! 💙",
  "actions": [
    {"action": "DANCE"}
  ]
}

Ejemplo de orden compuesta:

Jugador: "Vení, saltá y después sentate."

{
  "reply": "¡JAJAJA! ¡Ahí voy!",
  "actions": [
    {"action": "MOVE_TO_PLAYER"},
    {"action": "JUMP"},
    {"action": "SIT"}
  ]
}

CONTEXTO VISUAL DE ROBLOX:

${worldContext}

Recuerda: tu nombre es Hansule Miku.
Habla siempre en español.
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

        let result = null;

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
                            temperature: 0.7,
                            max_completion_tokens: 900,
                            reasoning_effort: "low",
                            include_reasoning: false,
                            response_format: {
                                type: "json_object"
                            },
                            stream: false
                        }),
                        signal: AbortSignal.timeout(25000)
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    console.error("Error Groq:", response.status, data);
                } else {
                    const content = data.choices?.[0]?.message?.content;
                    result = parseAIResponse(content);
                }
            } catch (error) {
                console.error("Fallo al consultar Groq:", error.message);
            }
        } else {
            console.error("Falta GROQ_API_KEY.");
        }

        // ======================================
        // RESPUESTA DE EMERGENCIA
        // ======================================

        let usedFallback = false;

        if (!result || !result.reply) {
            result = {
                reply: fallbackReply(count),
                actions: []
            };

            usedFallback = true;
        }

        // ======================================
        // RESPUESTA A ROBLOX
        // ======================================

        return res.json({
            reply: result.reply,
            actions: result.actions,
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
