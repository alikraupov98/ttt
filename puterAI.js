/**
 * Интеграция с Puter.js для работы с ИИ
 * Поддерживает несколько моделей: gpt-5.4-nano, claude, gemini
 */

import puter from 'puter';

class PuterAI {
  constructor(authToken, model = 'gpt-5.4-nano') {
    this.authToken = authToken;
    this.model = model;
    this.supportedModels = ['gpt-5.4-nano', 'claude', 'gemini'];
    
    if (!this.supportedModels.includes(model)) {
      console.warn(`⚠️  Модель "${model}" может быть недоступна. Используются: ${this.supportedModels.join(', ')}`);
    }

    // Инициализируем Puter с auth-токеном
    if (authToken) {
      puter.auth.setAuthToken(authToken);
    }
  }

  /**
   * Изменить модель ИИ
   * @param {string} newModel - Название новой модели
   */
  setModel(newModel) {
    if (!this.supportedModels.includes(newModel)) {
      throw new Error(`Неподдерживаемая модель: ${newModel}. Доступные: ${this.supportedModels.join(', ')}`);
    }
    this.model = newModel;
    console.log(`✅ Модель изменена на: ${newModel}`);
  }

  /**
   * Получить ответ от ИИ
   * @param {string} userMessage - Сообщение пользователя
   * @param {Array} conversationHistory - История диалога (опционально)
   * @returns {Promise<string>} Ответ от ИИ
   */
  async getResponse(userMessage, conversationHistory = []) {
    try {
      // Формируем сообщения для API
      const messages = [
        ...conversationHistory,
        {
          role: 'user',
          content: userMessage
        }
      ];

      // Вызываем Puter.js AI API
      const response = await puter.ai.chat({
        messages: messages,
        model: this.model
      });

      // Извлекаем текст ответа
      const aiResponse = response.message || response.content || response.text || '';
      
      if (!aiResponse) {
        throw new Error('Пустой ответ от ИИ');
      }

      return aiResponse;
    } catch (error) {
      console.error('❌ Ошибка при обращении к Puter.js AI:', error.message);
      throw error;
    }
  }

  /**
   * Получить список доступных моделей
   */
  getAvailableModels() {
    return this.supportedModels;
  }

  /**
   * Получить текущую модель
   */
  getCurrentModel() {
    return this.model;
  }
}

export default PuterAI;
