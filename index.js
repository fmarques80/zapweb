const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const axios = require("axios");
const contexto = require("./contexto");
require("dotenv").config();

// Configuração do WhatsApp
const client = new Client({
    authStrategy: new LocalAuth({
        clientId: "bot-roleplay" // identificador único da sessão (pode dar qualquer nome)
    }),
    puppeteer: { 
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox'
        ]
     }
});

client.on("qr", qr => {
    qrcode.generate(qr, { small: true });
});

client.on("ready", () => {
    console.log("✅ Bot conectado ao WhatsApp!");
});

// Função para chamar a API do OpenRouter
async function gerarResposta(prompt) {
    try {
        const response = await axios.post(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                model: "mistralai/mistral-small-3.1-24b-instruct:free", // pode trocar por outro modelo do catálogo OpenRouter
                messages: [
                    { role: "system", content: contexto },
                    { role: "user", content: prompt }
                ]
            },
            {
                headers: {
                    "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );

        return response.data.choices[0].message.content;
    } catch (err) {
        console.error("Erro OpenRouter:", err.response?.data || err.message);
        return "⚠️ Ocorreu um erro ao gerar a resposta.";
    }
}

// Responder mensagens no WhatsApp
client.on("message", async msg => {
    if (!msg.fromMe) {
        console.log(`📩 Mensagem recebida de ${msg.from}: ${msg.body}`);
        
        const resposta = await gerarResposta(msg.body);


        // delay aleatório entre 45 segundos (45000 ms) e 5 minutos (300000 ms)
        const min = 45000;
        const max = 300000;
        const delay = Math.floor(Math.random() * (max - min + 1)) + min;

        console.log(`⏳ Vai responder em ${(delay / 1000).toFixed(0)} segundos`);

        const chat = await msg.getChat();

         // mostra "digitando..."
        chat.sendStateTyping();
 

         setTimeout(() => {
            client.sendMessage(msg.from, resposta);
        }, delay);
    }
});

client.initialize();
