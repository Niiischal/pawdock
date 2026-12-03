import React from 'react';
import { View, Image } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

interface AvatarProps {
  name: string;
  photoUri?: string | null;
  size?: number;
}

export function Avatar({ name, photoUri, size = 40 }: AvatarProps) {
  const { colors, radius } = useTheme();
  const initial = name.trim().charAt(0).toUpperCase();

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.full,
        backgroundColor: colors.brandSoft,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={{ width: size, height: size }} />
      ) : (
        <Text
          variant="label"
          color="brand"
          style={{ fontSize: size * 0.4, lineHeight: size * 0.5 }}
        >
          {initial}
        </Text>
      )}
    </View>
  );
}
