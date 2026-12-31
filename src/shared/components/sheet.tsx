import { useContext, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { useAppInactive } from '@/shared/components/app-cover';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { CloseIcon } from '@/shared/components/icons';
import { MAX_CONTENT_WIDTH } from '@/shared/constants';
import { shape, space, usePalette } from '@/shared/theme';

interface SheetProps {
  title: string;
  onClose: () => void;
  /** testID of the scrolling content, which holds the rows. */
  contentTestID: string;
  children: ReactNode;
}

/** A bottom sheet on the built-in Modal. It is mounted only while open. */
export function Sheet({ title, onClose, contentTestID, children }: SheetProps) {
  const palette = usePalette();
  const inactive = useAppInactive();
  // The sheet is edge to edge: its last row must scroll above the navigation or gesture bar (F-UI-14).
  const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: palette.scrim }}
      >
        <View
          style={{
            maxHeight: '85%',
            width: '100%',
            maxWidth: MAX_CONTENT_WIDTH,
            alignSelf: 'center',
            backgroundColor: palette.surface,
            borderTopLeftRadius: shape.radius,
            borderTopRightRadius: shape.radius,
            paddingTop: space.s3,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingLeft: space.s4,
              paddingRight: space.s2,
            }}
          >
            <View style={{ flexShrink: 1 }}>
              <AppText variant="heading" accessibilityRole="header">
                {title}
              </AppText>
            </View>
            <Button
              variant="plain"
              accessibilityLabel="Close list"
              icon={<CloseIcon />}
              onPress={onClose}
            />
          </View>
          <ScrollView
            testID={contentTestID}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: space.s4, paddingBottom: space.s4 + bottomInset, gap: space.s2 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
      {inactive ? (
        <View
          testID="sheet-privacy-cover"
          style={[StyleSheet.absoluteFill, { backgroundColor: palette.cover }]}
        />
      ) : null}
    </Modal>
  );
}
