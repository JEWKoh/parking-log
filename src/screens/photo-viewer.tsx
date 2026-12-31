import { Image, Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <SafeAreaView testID="photo-viewer" style={{ flex: 1, backgroundColor: palette.background }}>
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
      </SafeAreaView>
      {inactive ? (
        <View testID="viewer-privacy-cover" style={[StyleSheet.absoluteFill, { backgroundColor: palette.cover }]} />
      ) : null}
    </Modal>
  );
}
