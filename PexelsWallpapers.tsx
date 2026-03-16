import { ActivityIndicator, Dimensions, StyleSheet, View } from 'react-native';
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

const uri = `https://api.pexels.com/v1/search?query=mobile wallpaper&orientation=portrait`;

type SearchPayload = {
  total_results: number;
  page: number;
  per_page: number;
  photos: Photo[];
};

type Photo = {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  photographer_id: number;
  avg_color: string;
  src: {
    original: string;
    large2x: string;
    large: string;
    medium: string;
    small: string;
    portrait: string;
    landscape: string;
    tiny: string;
  };
  liked: boolean;
  alt: string;
};

const { width } = Dimensions.get('screen');
const _imageWidth = width * 0.7;
const _imageHeight = _imageWidth * 1.76;
const _spacing = 12;

function Photo({
  item,
  index,
  scrollX,
}: {
  item: Photo;
  index: number;
  scrollX: SharedValue<number>;
}) {
  // Card container animation — scale + translateY for depth bounce
  const cardStylez = useAnimatedStyle(() => {
    const scale = interpolate(
      scrollX.value,
      [index - 1, index, index + 1],
      [0.88, 1, 0.88],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      scrollX.value,
      [index - 1, index, index + 1],
      [30, 0, 30],
      Extrapolation.CLAMP,
    );
    return {
      transform: [{ scale }, { translateY }],
    };
  });

  // Inner image parallax — directional rotation + zoom
  const imageStylez = useAnimatedStyle(() => {
    const scale = interpolate(
      scrollX.value,
      [index - 1, index, index + 1],
      [1.4, 1, 1.4],
      Extrapolation.CLAMP,
    );
    const rotate = interpolate(
      scrollX.value,
      [index - 1, index, index + 1],
      [-15, 0, 15], // ← directional: left tilts left, right tilts right
      Extrapolation.CLAMP,
    );
    return {
      transform: [{ scale }, { rotate: `${rotate}deg` }],
    };
  });

  return (
    <Animated.View
      style={[
        {
          width: _imageWidth,
          height: _imageHeight,
          overflow: 'hidden',
          borderRadius: 16,
        },
        cardStylez,
      ]}
    >
      <Animated.Image
        renderToHardwareTextureAndroid
        source={{ uri: item.src.large }}
        style={[{ flex: 1 }, imageStylez]}
      />
    </Animated.View>
  );
}

// BackdropPhoto — add renderToHardwareTextureAndroid
function BackdropPhoto({ photo, index, scrollX }) {
  const stylez = useAnimatedStyle(() => {
    return {
      opacity: interpolate(
        scrollX.value,
        [index - 1, index - 0.4, index, index + 0.4, index + 1],
        [0, 0.4, 1, 0.4, 0],
        Extrapolation.CLAMP,
      ),
    };
  });

  return (
    <Animated.Image
      renderToHardwareTextureAndroid // ← GPU layer on Android
      source={{ uri: photo.src.medium }}
      style={[StyleSheet.absoluteFillObject, stylez]}
      blurRadius={50}
    />
  );
}

const PexelsWallpapers = () => {
  const { data, isLoading } = useQuery<SearchPayload>({
    queryKey: ['wallpapers'],
    queryFn: async (): Promise<SearchPayload> => {
      const response = await fetch(uri, {
        headers: {
          Authorization:
            'FiKnRZYJsoClKjR3DikkWWZqCLqbRN2wfdnJOe2YhdbW159nnuFS6E6C',
        },
      });
      return response.json();
    },
  });

  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(e => {
    scrollX.value = e.contentOffset.x / (_imageWidth + _spacing);
  });

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // In PexelsWallpapers return — add dim overlay + tweak FlatList
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#000',
      }}
    >
      {/* Backdrop */}
      <View style={StyleSheet.absoluteFillObject}>
        {data?.photos.map((photo, index) => (
          <BackdropPhoto
            key={photo.id}
            photo={photo}
            index={index}
            scrollX={scrollX}
          />
        ))}
      </View>

      {/* Dim overlay — tune opacity to taste (0.4–0.65) */}
      <View
        style={[
          StyleSheet.absoluteFillObject,
          { backgroundColor: 'rgba(0,0,0,0.55)' },
        ]}
      />

      <Animated.FlatList
        data={data?.photos}
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={5}
        removeClippedSubviews
        keyExtractor={item => String(item.id)}
        horizontal
        snapToInterval={_imageWidth + _spacing}
        decelerationRate="fast"
        overScrollMode="never" // ← Android rubber-band khatam
        bounces={false} // ← iOS rubber-band khatam
        contentContainerStyle={{
          gap: _spacing,
          paddingHorizontal: (width - _imageWidth) / 2,
        }}
        renderItem={({ item, index }) => (
          <Photo item={item} index={index} scrollX={scrollX} />
        )}
        onScroll={onScroll}
        scrollEventThrottle={1} // ← 16 → 1, har frame update milega
      />
    </View>
  );
};

export default PexelsWallpapers;

const styles = StyleSheet.create({});
