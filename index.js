/**
 * WhatsApp AI Bot
 * Бот для WhatsApp с поддержкой ИИ через Puter.js
 * 
 * Использует:
 * - whatsapp-web.js для подключения к WhatsApp
 * - Puter.js для работы с ИИ (gpt-5.4-nano, claude, gemini)
 * - Память диалогов (последние 5 сообщений на пользователя)
 */

import { Client, LocalAuth, MessageMedia } from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import dotenv from 'dotenv';
import PuterAI from './puterAI.js';
import DialogMemory from './dialogMemory.js';

// Загружаем переменные окружения
dotenv.config();

// Проверяем наличие auth-токена
const PUTER_AUTH_TOKEN = process.env.PUTER_AUTH_TOKEN;
if (!PUTER_AUTH_TOKEN) {
  console.error('❌ ОШИБКА: PUTER_AUTH_TOKEN не найден в .env файле');
  console.error('📝 Пожалуйста, добавьте PUTER_AUTH_TOKEN в файл .env');
  process.exit(1);
}

// Инициализируем компоненты
const aiModel = process.env.AI_MODEL || 'gpt-5.4-nano';
const puterAI = new PuterAI(PUTER_AUTH_TOKEN, aiModel);
// Было:
// const dialogMemory = new DialogMemory(5);

// Станет:
const maxMemory = parseInt(process.env.MAX_MEMORY_MESSAGES || '5', 10);
const dialogMemory = new DialogMemory(maxMemory); // Память последних 5 сообщений

// Инициализируем WhatsApp клиент
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  }
});

// Флаг для отслеживания готовности бота
let botReady = false;

/**
 * Обработчик QR-кода
 */
client.on('qr', (qr) => {
  console.log('\n📱 Отсканируйте QR-код для подключения к WhatsApp:');
  console.log('(Настройки → Связанные устройства → Подключить устройство)\n');
  qrcode.generate(qr, { small: true });
});

/**
 * Обработчик готовности клиента
 */
client.on('ready', () => {
  botReady = true;
  console.log('✅ Бот успешно подключен к WhatsApp!');
  console.log(`🤖 Используется модель ИИ: ${puterAI.getCurrentModel()}`);
  console.log('📨 Бот готов получать сообщения...\n');
});

/**
 * Обработчик аутентификации
 */
client.on('authenticated', () => {
  console.log('🔐 Аутентификация успешна!');
});

/**
 * Обработчик ошибок аутентификации
 */
client.on('auth_failure', (msg) => {
  console.error('❌ Ошибка аутентификации:', msg);
});

/**
 * Обработчик отключения
 */
client.on('disconnected', (reason) => {
  botReady = false;
  console.log('⚠️  Бот отключен:', reason);
});

/**
 * Основной обработчик входящих сообщений
 */
client.on('message', async (message) => {
  try {
    // Игнорируем сообщения от самого бота и системные сообщения
    if (message.fromMe || message.type !== 'chat') {
      return;
    }

    // Получаем информацию об отправителе
    const contact = await message.getContact();
    const phoneNumber = contact.id.user; // Номер телефона без @c.us
    const senderName = contact.name || contact.pushname || 'Пользователь';
    const userMessage = message.body.trim();

    console.log(`\n📨 Новое сообщение от ${senderName} (${phoneNumber}):`);
    console.log(`   "${userMessage}"`);

    // Показываем статус "печатает..."
    await message.react('⏳');

    // Добавляем сообщение пользователя в память
    dialogMemory.addMessage(phoneNumber, 'user', userMessage);

    // Получаем контекст диалога
    const conversationHistory = dialogMemory.getContextForAI(phoneNumber);

    // Получаем ответ от ИИ
    let aiResponse;
    try {
      aiResponse = await puterAI.getResponse(userMessage, conversationHistory);
    } catch (error) {
      console.error(`❌ Ошибка ИИ для ${senderName}:`, error.message);
      aiResponse = 'Извините, попробуйте ещё раз. Возникла ошибка при обработке вашего запроса.';
    }

    // Добавляем ответ ИИ в память
    dialogMemory.addMessage(phoneNumber, 'assistant', aiResponse);

    // Отправляем ответ
    await message.reply(aiResponse);
    await message.react('✅');

    console.log(`   ✅ Ответ отправлен (${aiResponse.length} символов)`);

    // Логируем статистику
    const stats = dialogMemory.getStats();
    console.log(`   📊 Активных пользователей: ${stats.totalUsers}`);

  } catch (error) {
    console.error('❌ Ошибка при обработке сообщения:', error);
    try {
      await message.reply('Извините, произошла ошибка. Попробуйте ещё раз.');
      await message.react('❌');
    } catch (replyError) {
      console.error('❌ Не удалось отправить сообщение об ошибке:', replyError);
    }
  }
});

/**
 * Обработчик ошибок клиента
 */
client.on('error', (error) => {
  console.error('❌ Ошибка WhatsApp клиента:', error);
});

/**
 * Команды для управления ботом (в комментариях для будущего расширения)
 */
// Примеры команд:
// /model claude - переключиться на Claude
// /model gemini - переключиться на Gemini
// /clear - очистить историю диалога
// /stats - показать статистику

/**
 * Запуск бота
 */
console.log('🚀 Запуск WhatsApp AI Bot...');
console.log(`📦 Версия: 1.0.0`);
console.log(`🤖 Модель ИИ: ${aiModel}`);
console.log('⏳ Подключение к WhatsApp...\n');

client.initialize();

/**
 * Обработчик завершения процесса
 */
process.on('SIGINT', async () => {
  console.log('\n\n👋 Завершение работы бота...');
  await client.destroy();
  console.log('✅ Бот остановлен');
  process.exit(0);
});

// Экспортируем для использования в других модулях (если нужно)
export { client, puterAI, dialogMemory };
