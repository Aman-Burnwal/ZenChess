import React, { useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { colors, spacing, borderRadius, shadows, minTouchSize } from '../theme';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
}

export const AnalysisPanel: React.FC = () => {
  const scrollRef = useRef<ScrollView>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Welcome to Zen Chess! Swipe down to see move history.',
      isUser: false,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const sendMessage = () => {
    if (inputText.trim()) {
      const newMessage: Message = {
        id: Date.now().toString(),
        text: inputText,
        isUser: true,
      };
      setMessages(prev => [...prev, newMessage]);
      setInputText('');
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Grab handle */}
      <View style={styles.grabHandle} />

      <Text style={styles.title}>Analysis</Text>

      <ScrollView
        ref={scrollRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg, index) => (
          <Animated.View
            key={msg.id}
            entering={FadeInUp.duration(200).delay(index * 30)}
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
          </Animated.View>
        ))}
      </ScrollView>

      {/* Input bar */}
      <View style={[styles.inputContainer, isFocused && styles.inputContainerFocused]}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Ask for analysis…"
          placeholderTextColor={colors.text.muted}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onSubmitEditing={sendMessage}
          returnKeyType="send"
        />
        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={sendMessage}
          activeOpacity={0.7}
          disabled={!inputText.trim()}
        >
          <Text style={styles.sendIcon}>↑</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.cream,
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.base,
  },
  grabHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border.cream,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.slate,
    marginBottom: spacing.md,
    letterSpacing: -0.3,
  },
  // ─── Messages ───────────────────────────────────────
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  messageBubble: {
    padding: spacing.md,
    maxWidth: '82%',
    ...shadows.soft,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary.slate,
    borderRadius: borderRadius.xl,
    borderBottomRightRadius: borderRadius.sm,
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    backgroundColor: colors.background.white,
    borderRadius: borderRadius.xl,
    borderBottomLeftRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border.cream,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  userText: {
    color: colors.text.cream,
  },
  assistantText: {
    color: colors.text.slate,
  },
  // ─── Input bar ──────────────────────────────────────
  inputContainer: {
    flexDirection: 'row',
    marginTop: spacing.md,
    borderWidth: 2,
    borderColor: colors.border.cream,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.background.white,
    alignItems: 'center',
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    paddingVertical: spacing.xs,
  },
  inputContainerFocused: {
    borderColor: colors.primary.slate,
    // Focus glow
    shadowColor: colors.primary.slate,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  input: {
    flex: 1,
    minHeight: minTouchSize,
    color: colors.text.slate,
    fontSize: 14,
  },
  sendButton: {
    width: minTouchSize,
    height: minTouchSize,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary.slate,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: colors.border.cream,
  },
  sendIcon: {
    color: colors.background.cream,
    fontSize: 18,
    fontWeight: '700',
  },
});
