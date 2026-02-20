import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { colors } from '../theme';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
}

export const AnalysisPanel: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Welcome to Zen Chess! Swipe down to see move history.',
      isUser: false,
    },
  ]);
  const [inputText, setInputText] = useState('');

  const sendMessage = () => {
    if (inputText.trim()) {
      const newMessage: Message = {
        id: Date.now().toString(),
        text: inputText,
        isUser: true,
      };
      setMessages(prev => [...prev, newMessage]);
      setInputText('');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Analysis</Text>
      <ScrollView style={styles.messagesContainer}>
        {messages.map(msg => (
          <View
            key={msg.id}
            style={[
              styles.messageBubble,
              msg.isUser ? styles.userMessage : styles.assistantMessage,
            ]}
          >
            <Text
              style={[
                styles.messageText,
                msg.isUser ? styles.userText : styles.assistantText,
              ]}
            >
              {msg.text}
            </Text>
          </View>
        ))}
      </ScrollView>
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Ask for analysis..."
          placeholderTextColor={colors.text.muted}
        />
        <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.cream,
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.slate,
    marginBottom: 16,
  },
  messagesContainer: {
    flex: 1,
  },
  messageBubble: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    maxWidth: '80%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary.slate,
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    backgroundColor: colors.border.cream,
  },
  messageText: {
    fontSize: 14,
  },
  userText: {
    color: colors.text.cream,
  },
  assistantText: {
    color: colors.text.slate,
  },
  inputContainer: {
    flexDirection: 'row',
    marginTop: 16,
  },
  input: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: colors.border.cream,
    borderRadius: 8,
    paddingHorizontal: 12,
    color: colors.text.slate,
  },
  sendButton: {
    marginLeft: 8,
    paddingHorizontal: 16,
    backgroundColor: colors.primary.slate,
    borderRadius: 8,
    justifyContent: 'center',
  },
  sendButtonText: {
    color: colors.text.cream,
    fontWeight: '600',
  },
});
