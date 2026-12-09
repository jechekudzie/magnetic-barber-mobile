import { ReactNode, useState } from 'react';
import {
    Image,
    ImageSourcePropType,
    KeyboardAvoidingView,
    NativeScrollEvent,
    NativeSyntheticEvent,
    RefreshControl,
    ScrollView,
    View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark } from '@shared/components/Logo';
import { TopBar } from '@shared/components/TopBar';
import { Display, Eyebrow } from '@shared/components/Text';
import { COLORS } from '@theme/fonts';

const ATMOSPHERE = require('@assets/brand/atmosphere.png');

/**
 * The room the app sits in.
 *
 * The printed price cards are not flat black — they are black marble lit
 * warm from above, with the gold picking up that light. This is the same
 * idea: a gold wash falling from the top centre, carrying a whisper of
 * smoke, gone by the middle of the screen.
 *
 * A baked PNG rather than a gradient component on purpose. The website's is
 * a radial gradient anchored at the top centre, which no linear gradient
 * reproduces, and every gradient library for React Native is a native module
 * — and a new native module means a full rebuild before the app will even
 * start, which is a steep price for decoration.
 *
 * Drawn outside the safe area, so the colour runs up behind the status bar
 * and the notch. Inside it, the inset left a flat black band across the top
 * of every screen and the brand appeared to start an inch down the phone.
 */
function Atmosphere({ topInset }: { topInset: number }) {
    return (
        <Image
            source={ATMOSPHERE}
            accessibilityIgnoresInvertColors
            pointerEvents="none"
            resizeMode="stretch"
            style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                // Tall enough that the fade finishes off screen rather than
                // stopping in a visible line partway down.
                height: 760 + topInset,
            }}
        />
    );
}

/**
 * The dark gold room every screen sits in.
 *
 * Keyboard handling lives here rather than in each screen, because every
 * screen that takes typing had the same bug: the keyboard comes up and sits
 * on top of the field being filled, and on the sign in screens that is the
 * password — the one field somebody cannot type blind.
 *
 * Both platforms get behavior="padding", which is not what React Native's
 * own docs suggest for Android. They suggest "height", and "height" is what
 * this used to pass, and on Android it made the bug worse rather than
 * better: edge to edge is mandatory from SDK 55, so the window no longer
 * resizes itself for the keyboard, and "height" shrank the container
 * underneath a keyboard that was already overlaying it. Padding leaves the
 * container where it is and insets the bottom, which is the one thing both
 * platforms agree on. Android's ScrollView then scrolls the focused field up
 * on its own, the way it does in a native app; iOS needs
 * automaticallyAdjustKeyboardInsets for the same effect.
 *
 * keyboardVerticalOffset stays 0. This view's bottom edge is the window's
 * bottom edge, which is what the offset measures from; the earlier
 * insets.top lifted the content by the height of the notch on top of the
 * keyboard, pushing the first field off the top of short screens.
 */
export function Screen({
    children,
    scroll = true,
    footer,
    onRefresh,
    refreshing = false,
    glow = true,
    topBar,
}: {
    children: ReactNode;
    scroll?: boolean;
    footer?: ReactNode;
    onRefresh?: () => void;
    refreshing?: boolean;
    glow?: boolean;
    /** The bar across the top: mark or back, the shop's state, and the bell. */
    topBar?: {
        title?: string;
        onBack?: () => void;
        unread?: number;
        onBell?: () => void;
        showStatus?: boolean;
    };
}) {
    const insets = useSafeAreaInsets();

    /*
     * The bar has no border until the content starts sliding under it. A
     * permanent line boxes the screen in; a line that appears on scroll says
     * "there is more above" at the moment that is true.
     */
    const [lifted, setLifted] = useState(false);

    function watchScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
        const y = event.nativeEvent.contentOffset.y;

        if (y > 4 !== lifted) {
            setLifted(y > 4);
        }
    }

    const body = scroll ? (
        <ScrollView
            className="flex-1"
            contentContainerClassName="px-5 pt-3 pb-12"
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            // iOS adds the keyboard height to the scroll insets, so whatever
            // is focused can always be brought above it. A no op on Android,
            // where the padding above and the platform's own scroll to focus
            // do the same job.
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
            onScroll={topBar ? watchScroll : undefined}
            scrollEventThrottle={32}
            refreshControl={
                onRefresh ? (
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={COLORS.gold}
                        colors={[COLORS.gold]}
                        progressViewOffset={8}
                    />
                ) : undefined
            }
        >
            {children}
        </ScrollView>
    ) : (
        <View className="flex-1 px-5 pt-3">{children}</View>
    );

    return (
        // The glow sits on this, outside the inset, so it reaches the notch.
        <View className="flex-1 bg-ink">
            {glow ? <Atmosphere topInset={insets.top} /> : null}

            <SafeAreaView className="flex-1" edges={['top', 'left', 'right']}>
                {topBar ? (
                    <View
                        className={
                            lifted ? 'border-b border-white/[0.08] bg-ink/95' : 'border-b border-transparent'
                        }
                    >
                        <TopBar {...topBar} />
                    </View>
                ) : null}

                <KeyboardAvoidingView className="flex-1" behavior="padding">
                    {body}

                    {footer ? (
                        <View className="border-t border-white/[0.08] bg-panel px-5 pb-7 pt-4">
                            {footer}
                        </View>
                    ) : null}
                </KeyboardAvoidingView>
            </SafeAreaView>
        </View>
    );
}

/**
 * The opening of a screen: the mark, a gold eyebrow, then the headline. Same
 * three beats as every section of the website.
 */
export function ScreenHeader({
    eyebrow,
    title,
    children,
    withMark = false,
    image,
    imageFocus = 'center',
}: {
    eyebrow?: string;
    title: string;
    children?: ReactNode;
    withMark?: boolean;
    /**
     * A photo from the shop shown as a card above the title, the app's
     * version of the photo band at the top of each page on the website.
     */
    image?: ImageSourcePropType;
    /** Which part of a portrait shot to keep when it is cropped wide. */
    imageFocus?: 'top' | 'center';
}) {
    return (
        <View className="mb-7">
            {image ? (
                <View className="mb-6 h-44 overflow-hidden rounded-2xl border border-gold/25 bg-panel">
                    <Image
                        source={image}
                        resizeMode="cover"
                        accessibilityIgnoresInvertColors
                        style={{
                            width: '100%',
                            // Taller than the card, shifted up, so a portrait
                            // shot shows faces rather than the cape.
                            height: imageFocus === 'top' ? '170%' : '100%',
                            marginTop: imageFocus === 'top' ? '-8%' : 0,
                        }}
                    />
                    <View className="absolute inset-0 bg-ink/20" />
                </View>
            ) : null}

            {withMark ? (
                <View className="mb-4 flex-row items-center justify-between">
                    <LogoMark size={34} />
                    {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
                </View>
            ) : eyebrow ? (
                <Eyebrow className="mb-3">{eyebrow}</Eyebrow>
            ) : null}

            <Display>{title}</Display>

            {children}
        </View>
    );
}
