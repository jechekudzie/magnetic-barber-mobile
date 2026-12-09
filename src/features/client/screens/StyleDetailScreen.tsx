import { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Clock, Scissors } from 'lucide-react-native';

import { fetchBranches } from '@api/catalog';
import type { ClientStackProps } from '@navigation/types';
import { Button } from '@shared/components/Button';
import { Panel } from '@shared/components/Panel';
import { Screen } from '@shared/components/Screen';
import { Body, Display, Eyebrow, Figure, Muted, Strong } from '@shared/components/Text';
import { COLORS } from '@theme/fonts';

/**
 * One look from every angle the shop has photographed it: a large photo and
 * a row of the other angles to switch between. A style with only a cover
 * shows just the cover, exactly as the website does.
 */
export function StyleDetailScreen({ navigation, route }: ClientStackProps<'StyleDetail'>) {
    const { style } = route.params;
    const [active, setActive] = useState(0);
    const current = style.views[active] ?? style.views[0];

    const branches = useQuery({ queryKey: ['branches'], queryFn: fetchBranches });
    const branch = branches.data?.[0];
    const price = style.service?.price;

    return (
        <Screen topBar={{ title: `No. ${style.code}`, onBack: () => navigation.goBack() }}>
            <View className="overflow-hidden rounded-2xl border border-gold/25 bg-panel">
                {current ? (
                    <Image
                        source={{ uri: current.url }}
                        resizeMode="cover"
                        accessibilityLabel={`${style.name}, ${current.label.toLowerCase()}`}
                        style={{ width: '100%', aspectRatio: 4 / 5 }}
                    />
                ) : (
                    <View className="items-center justify-center" style={{ aspectRatio: 4 / 5 }}>
                        <Scissors size={48} color={COLORS.smoke} />
                    </View>
                )}

                {current && style.views.length > 1 ? (
                    <View className="absolute bottom-3 left-3 rounded-full bg-ink/80 px-3 py-1">
                        <Eyebrow className="text-bone">{current.label}</Eyebrow>
                    </View>
                ) : null}
            </View>

            {style.views.length > 1 ? (
                <View className="mt-3 flex-row gap-2.5" accessibilityLabel="Angles of this cut">
                    {style.views.map((view, index) => (
                        <Pressable
                            key={view.view}
                            accessibilityRole="button"
                            accessibilityLabel={view.label}
                            accessibilityState={{ selected: index === active }}
                            onPress={() => setActive(index)}
                            className={`flex-1 overflow-hidden rounded-xl border-2 ${
                                index === active ? 'border-gold' : 'border-transparent'
                            }`}
                        >
                            <Image
                                source={{ uri: view.url }}
                                resizeMode="cover"
                                accessibilityIgnoresInvertColors
                                style={{ width: '100%', aspectRatio: 1 }}
                            />
                        </Pressable>
                    ))}
                </View>
            ) : null}

            <View className="mt-7 flex-row items-baseline">
                <Figure className="text-3xl">{style.code}</Figure>
                <Display className="ml-3 flex-1">{style.name}</Display>
            </View>

            {style.description ? (
                <Body className="mt-3 leading-6 text-smoke">{style.description}</Body>
            ) : null}

            <Panel className="mt-6 flex-row px-5 py-4">
                <View className="flex-1">
                    <Eyebrow className="text-smoke">Usually takes</Eyebrow>
                    <View className="mt-1.5 flex-row items-center">
                        <Clock size={13} color={COLORS.gold} />
                        <Strong className="ml-1.5">{style.typical_duration_minutes} min</Strong>
                    </View>
                </View>
                {price ? (
                    <View className="flex-1">
                        <Eyebrow className="text-smoke">From</Eyebrow>
                        <Figure className="mt-1 text-xl">{price.formatted}</Figure>
                    </View>
                ) : null}
                <View className="flex-1">
                    <Eyebrow className="text-smoke">Suits</Eyebrow>
                    <Strong className="mt-1.5">{style.gender_label}</Strong>
                </View>
            </Panel>

            {style.service ? (
                <Muted className="mt-4">Booked as {style.service.name}.</Muted>
            ) : null}

            <Button
                label="Book this cut"
                className="mt-7"
                onPress={() =>
                    navigation.navigate('Tabs', {
                        screen: 'Book',
                        params: { serviceId: style.service?.id, styleId: style.id },
                    } as never)
                }
            />

            {branch?.whatsapp_link ? (
                <Button
                    label="Ask on WhatsApp"
                    variant="secondary"
                    className="mt-3"
                    onPress={() =>
                        void Linking.openURL(
                            `${branch.whatsapp_link}?text=${encodeURIComponent(
                                `Hi Magnetic, I would like number ${style.code}, the ${style.name}.`,
                            )}`,
                        )
                    }
                />
            ) : null}
        </Screen>
    );
}
