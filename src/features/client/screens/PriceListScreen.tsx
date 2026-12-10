import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { errorMessage } from '@api/client';
import { fetchBranches, fetchHouseCallMenu, fetchPriceList } from '@api/catalog';
import { PriceRow } from '@features/client/components/PriceRow';
import type { ClientTabProps } from '@navigation/types';
import { Panel } from '@shared/components/Panel';
import { Screen, ScreenHeader } from '@shared/components/Screen';
import { PHOTOS } from '@shared/photos';
import { ErrorState, Loading } from '@shared/components/States';
import { Body, Eyebrow, Heading, Muted, Strong } from '@shared/components/Text';
import type { Audience } from '@shared/types';

/**
 * The shop's two printed cards, as cards.
 *
 * Showing one merged list would be wrong rather than merely cluttered: the
 * same job is priced differently on each card, so a single list has two
 * entries for a dye at two prices and no way to tell which is yours.
 */
type CardKey = Audience | 'house';

const CARDS: Array<{ key: CardKey; label: string }> = [
    { key: 'men', label: "Men's" },
    { key: 'women', label: 'Ladies' },
];

/**
 * The house-call card is a third menu, not a surcharge on the other two: a
 * standard cut is $40 at the door, and it prices kids' combinations the shop
 * card does not have. It reads Men, Ladies, Kids like the printed card.
 */
const HOUSE_GROUPS: Array<{ key: Audience; label: string }> = [
    { key: 'men', label: 'Men' },
    { key: 'women', label: 'Ladies' },
    { key: 'kids', label: 'Kids' },
];

export function PriceListScreen({ navigation }: ClientTabProps<'Prices'>) {
    const [card, setCard] = useState<CardKey>('men');

    const branches = useQuery({ queryKey: ['branches'], queryFn: fetchBranches });
    const branch = branches.data?.[0];

    const priceList = useQuery({
        queryKey: ['price-list', branch?.slug],
        queryFn: () => fetchPriceList(branch!.slug),
        enabled: Boolean(branch),
    });

    const houseMenu = useQuery({
        queryKey: ['house-call-menu', branch?.slug],
        queryFn: () => fetchHouseCallMenu(branch!.slug),
        enabled: Boolean(branch?.house_call_enabled),
    });

    if (branches.isPending || priceList.isPending) {
        return (
            <Screen>
                <Loading label="Fetching the price list" />
            </Screen>
        );
    }

    if (branches.isError || priceList.isError) {
        return (
            <Screen>
                <ErrorState
                    message={errorMessage(branches.error ?? priceList.error)}
                    onRetry={() => {
                        void branches.refetch();
                        void priceList.refetch();
                    }}
                />
            </Screen>
        );
    }

    // The chosen card, anything priced the same on both, and the kids cut,
    // which the shop prints on the men's card.
    const houseServices = (houseMenu.data ?? []).flatMap((category) => category.services ?? []);
    const cards =
        houseServices.length > 0 ? [...CARDS, { key: 'house' as const, label: 'House calls' }] : CARDS;
    const onHouseCard = card === 'house';

    const visible = (audience: Audience): boolean =>
        audience === card || audience === 'unisex' || (audience === 'kids' && card === 'men');

    const categories = (priceList.data ?? [])
        .map((category) => ({
            ...category,
            services: (category.services ?? []).filter((service) => visible(service.audience)),
        }))
        .filter((category) => category.services.length > 0);

    return (
        <Screen
            onRefresh={() => void priceList.refetch()}
            refreshing={priceList.isRefetching}
            topBar={{ title: branch?.name }}
        >
            <ScreenHeader
                eyebrow={branch?.name}
                title="Price list"
                image={PHOTOS.prices}
                imageFocus="top"
            >
                <Muted className="mt-3 leading-6">Clean cuts, fresh looks, confidence.</Muted>
            </ScreenHeader>

            <View className="mb-7 flex-row rounded-xl border border-white/[0.08] bg-panel p-1">
                {cards.map((option) => (
                    <Pressable
                        key={option.key}
                        accessibilityRole="button"
                        accessibilityState={{ selected: card === option.key }}
                        onPress={() => setCard(option.key)}
                        className={`flex-1 items-center rounded-lg py-3 ${
                            card === option.key ? 'bg-gold' : ''
                        }`}
                    >
                        <Body
                            className={`text-sm ${
                                card === option.key ? 'font-semibold text-ink' : 'text-smoke'
                            }`}
                        >
                            {option.label}
                        </Body>
                    </Pressable>
                ))}
            </View>

            {onHouseCard ? (
                <>
                    <Muted className="mb-6 leading-5">
                        We come to you. These prices are all in: the trip is included, so what
                        you see is what you pay.
                    </Muted>

                    {HOUSE_GROUPS.map((group) => {
                        const lines = houseServices.filter(
                            (service) => service.audience === group.key,
                        );

                        if (lines.length === 0) {
                            return null;
                        }

                        return (
                            <View key={group.key} className="mb-9">
                                <Heading className="mb-4">{group.label}</Heading>
                                {lines.map((service) => (
                                    <PriceRow key={service.id} service={service} />
                                ))}
                            </View>
                        );
                    })}
                </>
            ) : null}

            {(onHouseCard ? [] : categories).map((category) => (
                <View key={category.id} className="mb-9">
                    <Heading>{category.name}</Heading>
                    {category.tagline ? (
                        <Muted className="mb-4 mt-1.5 leading-5">{category.tagline}</Muted>
                    ) : (
                        <View className="mb-4" />
                    )}

                    {category.services.map((service) => (
                        <PriceRow key={service.id} service={service} />
                    ))}
                </View>
            ))}

            <Panel
                className="mb-6 px-5 py-5"
                onPress={() => navigation.navigate('Styles')}
            >
                <Strong>The numbered gallery</Strong>
                <Muted className="mt-1.5 leading-5">
                    Twelve looks with a number each. Pick one and we will book the service it
                    is cut as.
                </Muted>
            </Panel>

            <Eyebrow className="mt-2 text-center text-smoke">
                Hair · Skin · Beard · Confidence
            </Eyebrow>
        </Screen>
    );
}
