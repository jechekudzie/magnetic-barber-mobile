import { useEffect, useMemo, useState } from "react";
import { Alert, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, UserRound } from "lucide-react-native";

import { errorMessage } from "@api/client";
import { fetchPriceList, fetchTeam } from "@api/catalog";
import { createWalkIn, searchClients, type WalkInMatch } from "@api/staff";
import { Button } from "@shared/components/Button";
import { Field } from "@shared/components/Field";
import { Panel } from "@shared/components/Panel";
import {
  isCompleteNumber,
  PhoneField,
  toE164,
  toLocalDigits,
} from "@shared/components/PhoneField";
import { Screen, ScreenHeader } from "@shared/components/Screen";
import { Eyebrow, Heading, Muted, Strong } from "@shared/components/Text";
import type { StaffStackProps } from "@navigation/types";
import type { Service } from "@shared/types";
import { useAuthStore } from "@stores/auth";
import { COLORS } from "@theme/fonts";

/** A row that toggles on tap, with a tick when it is on. */
function PickRow({
  title,
  subtitle,
  selected,
  onPress,
}: {
  title: string;
  subtitle?: string | null;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Panel
      accent={selected}
      className="mb-2.5 flex-row items-center justify-between px-4 py-4"
      onPress={onPress}
    >
      <View className="flex-1 pr-3">
        <Strong className={selected ? "text-bone" : "text-smoke"}>
          {title}
        </Strong>
        {subtitle ? <Muted className="mt-1">{subtitle}</Muted> : null}
      </View>

      <View
        className={`h-6 w-6 items-center justify-center rounded-full border ${
          selected ? "border-gold bg-gold" : "border-white/20"
        }`}
      >
        {selected ? <Check size={14} color={COLORS.ink} /> : null}
      </View>
    </Panel>
  );
}

/**
 * Taking someone at the door.
 *
 * Reception has the person in front of them, so this is one screen, not a
 * wizard: type the number they read out, pick them if they are known or just
 * leave a name if they are not, choose a cut and a barber, seat them. A
 * walk-in is served now, so there is no date or time to pick — the diary
 * takes it with the current minute.
 */
export function WalkInScreen({ navigation }: StaffStackProps<"WalkIn">) {
  const queryClient = useQueryClient();

  const branches = useAuthStore((state) => state.user?.branches ?? []);
  const branchSlug = useMemo(
    () => branches.find((branch) => branch.is_primary)?.slug ?? branches[0]?.slug,
    [branches],
  );

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [picked, setPicked] = useState<WalkInMatch | null>(null);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [barberId, setBarberId] = useState<string | null>(null);

  // Search on whichever the receptionist is leaning on: a few digits of the
  // number is the surest match, otherwise the name.
  const localDigits = toLocalDigits(phone);
  const term =
    localDigits.length >= 3
      ? localDigits
      : name.trim().length >= 2
        ? name.trim()
        : "";

  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const handle = setTimeout(() => setDebounced(term), 350);

    return () => clearTimeout(handle);
  }, [term]);

  const matches = useQuery({
    queryKey: ["walkin-clients", debounced],
    queryFn: () => searchClients(debounced),
    enabled: picked === null && debounced.length >= 2,
    staleTime: 1000 * 20,
  });

  const services = useQuery({
    queryKey: ["prices", branchSlug],
    queryFn: () => fetchPriceList(branchSlug as string),
    enabled: Boolean(branchSlug),
    staleTime: 1000 * 60 * 5,
  });

  const team = useQuery({
    queryKey: ["team"],
    queryFn: fetchTeam,
    staleTime: 1000 * 60 * 5,
  });

  const allServices: Service[] = useMemo(
    () => (services.data ?? []).flatMap((category) => category.services ?? []),
    [services.data],
  );

  const seat = useMutation({
    mutationFn: () =>
      createWalkIn({
        client: picked?.id,
        name: picked ? undefined : name.trim(),
        phone: picked ? undefined : toE164(phone),
        service_ids: serviceIds,
        staff: barberId ?? "any",
      }),
    onSuccess: async (appointment) => {
      await queryClient.invalidateQueries({ queryKey: ["diary"] });
      await queryClient.invalidateQueries({ queryKey: ["desk-lookup"] });
      await queryClient.invalidateQueries({ queryKey: ["earnings"] });

      navigation.replace("Job", { id: appointment.id });
    },
    onError: (error) => Alert.alert("Not seated", errorMessage(error)),
  });

  function toggleService(id: string) {
    setServiceIds((current) => {
      if (current.includes(id)) {
        return current.filter((value) => value !== id);
      }

      // Five is the booking's own ceiling; past that it is two visits.
      if (current.length >= 5) {
        return current;
      }

      return [...current, id];
    });
  }

  function priceLabel(service: Service): string {
    if (service.is_free) {
      return "Free";
    }

    if (service.price === null) {
      return "—";
    }

    return service.is_from_price
      ? `from ${service.price.formatted}`
      : service.price.formatted;
  }

  const hasWho =
    picked !== null || (name.trim().length >= 2 && isCompleteNumber(phone));
  const canSeat = hasWho && serviceIds.length >= 1;

  return (
    <Screen topBar={{ title: "Walk-in", onBack: () => navigation.goBack() }}>
      <ScreenHeader eyebrow="At the door" title="Take a walk-in">
        <Muted className="mt-3 leading-6">
          Find them by number or seat someone new. A cut, a barber, and they
          are on the diary now.
        </Muted>
      </ScreenHeader>

      {/* Who */}
      {picked ? (
        <Panel accent className="mb-4 flex-row items-center justify-between px-4 py-4">
          <View className="flex-1 pr-3">
            <Heading>{picked.name}</Heading>
            <Muted className="mt-1">
              {picked.account_number} · {picked.visit_count} visit
              {picked.visit_count === 1 ? "" : "s"}
            </Muted>
          </View>
          <Button
            label="Change"
            variant="ghost"
            onPress={() => {
              setPicked(null);
              setName("");
              setPhone("");
            }}
          />
        </Panel>
      ) : (
        <View>
          <Field
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="Tendai Moyo"
            autoCapitalize="words"
            autoCorrect={false}
          />
          <PhoneField label="Mobile number" value={phone} onChangeText={setPhone} />

          {debounced.length >= 2 && matches.isSuccess && matches.data.length > 0 ? (
            <View className="mb-4">
              <Eyebrow className="mb-2.5 text-smoke">Already on file</Eyebrow>
              {matches.data.map((match) => (
                <Panel
                  key={match.id}
                  className="mb-2.5 flex-row items-center px-4 py-3.5"
                  onPress={() => setPicked(match)}
                >
                  <UserRound size={16} color={COLORS.smoke} />
                  <View className="ml-3 flex-1">
                    <Strong>{match.name}</Strong>
                    <Muted className="mt-0.5">
                      {match.phone} · {match.visit_count} visit
                      {match.visit_count === 1 ? "" : "s"}
                    </Muted>
                  </View>
                </Panel>
              ))}
            </View>
          ) : null}
        </View>
      )}

      {/* Service */}
      <Heading className="mb-3 mt-2">The cut</Heading>
      {services.isPending ? (
        <Muted className="mb-4">Loading the price list…</Muted>
      ) : allServices.length === 0 ? (
        <Muted className="mb-4">This branch prices nothing yet.</Muted>
      ) : (
        <View className="mb-2">
          {allServices.map((service) => (
            <PickRow
              key={service.id}
              title={service.name}
              subtitle={`${priceLabel(service)} · ${service.duration_minutes} min`}
              selected={serviceIds.includes(service.id)}
              onPress={() => toggleService(service.id)}
            />
          ))}
        </View>
      )}

      {/* Barber */}
      <Heading className="mb-3 mt-4">The barber</Heading>
      <PickRow
        title="Anyone"
        subtitle="First free barber takes it from their diary"
        selected={barberId === null}
        onPress={() => setBarberId(null)}
      />
      {(team.data ?? []).map((member) => (
        <PickRow
          key={member.id}
          title={member.name}
          subtitle={member.title}
          selected={barberId === member.id}
          onPress={() => setBarberId(member.id)}
        />
      ))}

      <Button
        label="Seat them now"
        className="mb-6 mt-6"
        disabled={!canSeat}
        loading={seat.isPending}
        onPress={() => seat.mutate()}
      />
    </Screen>
  );
}
