import { useContext } from 'react';
import { Image, Modal, StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { useAppInactive } from '@/shared/components/app-cover';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { CloseIcon } from '@/shared/components/icons';
import { space, usePalette } from '@/shared/theme';

interface PhotoViewerProps {
  uri: string;
  position: number;
  total: number;
  onClose: () => void;
}

/**
 * One photo full screen, shown whole. No zoom, swipe or share: nothing leaves the app. The Modal
 * sits above AppCover, so it draws its own cover while the app is inactive (NF-SEC-20).
 */
export function PhotoViewer({ uri, position, total, onClose }: PhotoViewerProps) {
  const palette = usePalette();
  const inactive = useAppInactive();
  // A Modal can report no inset to SafeAreaView on Android, so the viewer pads by the provider's insets (F-UI-14).
  const insets = useContext(SafeAreaInsetsContext) ?? { top: 0, right: 0, bottom: 0, left: 0 };
  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <View
        testID="photo-viewer"
        style={{
          flex: 1,
          backgroundColor: palette.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingLeft: space.s4,
            paddingRight: space.s2,
            paddingVertical: space.s2,
          }}
        >
          <View style={{ flexShrink: 1 }}>
            <AppText variant="heading" accessibilityRole="header">
              {`Photo ${position} of ${total}`}
            </AppText>
          </View>
          <Button variant="plain" accessibilityLabel="Close" icon={<CloseIcon />} onPress={onClose} />
        </View>
        <View style={{ flex: 1, padding: space.s4 }}>
          <Image
            source={{ uri }}
            accessibilityLabel={`Photo ${position} of ${total}`}
            accessibilityIgnoresInvertColors
            resizeMode="contain"
            style={{ flex: 1, width: '100%' }}
          />
        </View>
      </View>
      {inactive ? (
        <View testID="viewer-privacy-cover" style={[StyleSheet.absoluteFill, { backgroundColor: palette.cover }]} />
      ) : null}
    </Modal>
  );
}
