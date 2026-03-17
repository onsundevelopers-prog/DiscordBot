require('dotenv').config({ path: 'discord.env' });
const { Client, GatewayIntentBits } = require('discord.js');
const { Anthropic } = require('@anthropic-ai/sdk');
const cron = require('node-cron');

// Initialize the Discord Client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

// Initialize Anthropic Client
const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
});

client.once('ready', () => {
    console.log('Bot online');
});

client.on('messageCreate', async (message) => {
    // Ignore bots
    if (message.author.bot) return;

    // Only respond to mentions
    if (!message.mentions.has(client.user)) return;

    // Clean up the prompt
    const prompt = message.content.replace(`<@${client.user.id}>`, '').trim();
    
    if (!prompt) {
        message.reply("Hello! I'm powered by Claude. Mention me and ask anything!");
        return;
    }

    try {
        // Show typing status
        await message.channel.sendTyping();

        const response = await anthropic.messages.create({
            model: "claude-3-5-sonnet-20240620",
            max_tokens: 1024,
            messages: [{ role: "user", content: prompt }],
        });

        const reply = response.content[0].text;
        
        // Discord has a 2000 character limit per message
        if (reply.length > 2000) {
            const chunks = reply.match(/[\s\S]{1,2000}/g);
            for (const chunk of chunks) {
                await message.reply(chunk);
            }
        } else {
            await message.reply(reply);
        }
    } catch (error) {
        console.error('Claude API Error:', error);
        message.reply("I'm sorry, I encountered an error while processing your request.");
    }
});

// Example Cron Job - Logs a status check every hour
cron.schedule('0 * * * *', () => {
    console.log('Hourly status check: Bot is still running smoothly.');
});

// Handle Login Errors
client.login(process.env.DISCORD_TOKEN).catch(err => {
    console.error('Failed to login to Discord:', err.message);
    console.log('Please make sure your DISCORD_TOKEN is correct in the discord.env file.');
});
