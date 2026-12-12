/**
 * @description LWC Chatbot - Floating overlay chat widget.
 *              Shows a chat icon button that opens an overlay chat window.
 *              Answers come from FAQ__c records matched via semantic similarity.
 * 
 * @author FAQ Chatbot Project
 * @date 2026
 */
import { LightningElement, track } from 'lwc';
import getAnswer from '@salesforce/apex/FaqChatController.getAnswer';

export default class FaqChatbot extends LightningElement {
    @track messages = [];
    userInput = '';
    isLoading = false;
    isOpen = false;
    messageIdCounter = 0;

    get isClosed() {
        return !this.isOpen;
    }

    get showWelcome() {
        return this.messages.length === 0;
    }

    get isSendDisabled() {
        return !this.userInput || this.userInput.trim() === '' || this.isLoading;
    }

    toggleChat() {
        this.isOpen = !this.isOpen;
    }

    handleInputChange(event) {
        this.userInput = event.target.value;
    }

    handleKeyUp(event) {
        if (event.key === 'Enter' && !this.isSendDisabled) {
            this.handleSend();
        }
    }

    handleChipClick(event) {
        const question = event.currentTarget.dataset.question;
        if (question) {
            this.userInput = question;
            this.handleSend();
        }
    }

    async handleSend() {
        const question = this.userInput.trim();
        if (!question) return;

        this.addMessage(question, 'user');
        this.userInput = '';

        const inputField = this.template.querySelector('lightning-input');
        if (inputField) {
            inputField.value = '';
        }

        this.isLoading = true;
        this.scrollToBottom();

        try {
            const response = await getAnswer({ userQuestion: question });

            if (response && response.found) {
                this.addMessage(response.answer, 'bot', response.matchedQuestion, response.score);
            } else {
                const message = response && response.message
                    ? response.message
                    : "Sorry, I couldn't find an answer. Please try rephrasing your question.";
                this.addMessage(message, 'bot');
            }
        } catch (error) {
            const errorMessage = error && error.body && error.body.message
                ? error.body.message
                : "Something went wrong. Please try again.";
            this.addMessage(errorMessage, 'bot');
        } finally {
            this.isLoading = false;
            this.scrollToBottom();
        }
    }

    addMessage(text, sender, matchedQuestion = null, score = null) {
        this.messageIdCounter++;
        const now = new Date();
        const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const message = {
            id: `msg-${this.messageIdCounter}`,
            text: text,
            sender: sender,
            isUser: sender === 'user',
            isBot: sender === 'bot',
            timestamp: timestamp,
            matchedQuestion: matchedQuestion,
            score: score,
            displayScore: score ? Math.round(score * 100) : null,
            containerClass: `message-container ${sender === 'user' ? 'user-container' : 'bot-container'}`,
            bubbleClass: `bubble ${sender === 'user' ? 'user-bubble' : 'bot-bubble'}`
        };

        this.messages = [...this.messages, message];

        // eslint-disable-next-line @lwc/lwc/no-async-operation
        setTimeout(() => { this.scrollToBottom(); }, 100);
    }

    scrollToBottom() {
        const chatMessages = this.template.querySelector('.chat-messages');
        if (chatMessages) {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    }
}