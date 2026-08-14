/**
 * Управление памятью диалогов
 * Сохраняет последние 5 сообщений для каждого пользователя
 */

class DialogMemory {
  constructor(maxMessages = 5) {
    this.maxMessages = maxMessages;
    this.conversations = new Map(); // Map<phoneNumber, Array<message>>
  }

  /**
   * Добавить сообщение в историю
   * @param {string} phoneNumber - Номер телефона пользователя
   * @param {string} role - 'user' или 'assistant'
   * @param {string} content - Содержание сообщения
   */
  addMessage(phoneNumber, role, content) {
    if (!this.conversations.has(phoneNumber)) {
      this.conversations.set(phoneNumber, []);
    }

    const conversation = this.conversations.get(phoneNumber);
    conversation.push({
      role,
      content,
      timestamp: new Date().toISOString()
    });

    // Сохраняем только последние N сообщений
    if (conversation.length > this.maxMessages) {
      conversation.shift();
    }
  }

  /**
   * Получить историю диалога
   * @param {string} phoneNumber - Номер телефона пользователя
   * @returns {Array} Массив сообщений
   */
  getConversation(phoneNumber) {
    return this.conversations.get(phoneNumber) || [];
  }

  /**
   * Получить контекст для отправки в ИИ
   * @param {string} phoneNumber - Номер телефона пользователя
   * @returns {Array} Массив сообщений в формате для API
   */
  getContextForAI(phoneNumber) {
    const conversation = this.getConversation(phoneNumber);
    return conversation.map(msg => ({
      role: msg.role,
      content: msg.content
    }));
  }

  /**
   * Очистить историю для пользователя
   * @param {string} phoneNumber - Номер телефона пользователя
   */
  clearConversation(phoneNumber) {
    this.conversations.delete(phoneNumber);
  }

  /**
   * Очистить все истории
   */
  clearAll() {
    this.conversations.clear();
  }

  /**
   * Получить статистику
   */
  getStats() {
    return {
      totalUsers: this.conversations.size,
      conversations: Array.from(this.conversations.entries()).map(([phone, msgs]) => ({
        phone,
        messageCount: msgs.length
      }))
    };
  }
}

export default DialogMemory;
