import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps } from "@react-navigation/native";

import type { Appointment, Style } from "@shared/types";

/**
 * The client side is not behind a login.
 *
 * Browsing, prices and booking all work signed out, because the website has
 * never asked for an account and making somebody sign up before they can book
 * is how a barbershop loses the booking. Signing in is a route inside this
 * stack rather than a gate in front of it, and it buys one thing: reading and
 * cancelling your own bookings.
 */
export type ClientStackParamList = {
  Tabs: undefined;
  /**
   * The confirmation slip. chosenBarber says whether the client asked for
   * that barber by name or the shop assigned one, which changes how the
   * slip is allowed to word it.
   */
  Booked: { appointment: Appointment; chosenBarber: boolean };
  /** `then` is where to land once the code checks out. */
  ClientLogin:
    | {
        then?: keyof ClientTabParamList;
        /** Open on "Create account", for somebody sent here by a booking. */
        register?: boolean;
        /** The name the booking was made in, so it is not asked again. */
        name?: string;
      }
    | undefined;
  StaffLogin: undefined;
  /** One booking in full, reached from the home card or the list. */
  BookingDetail: { id: string };
  /** Sending the shop a payment and its proof. */
  Pay: { id: string };
  /** Where the bell goes. */
  Notifications: undefined;
  /** The numbered gallery, reached from home or the price list. */
  Styles: undefined;
  /** One look from every angle, with a way to book it. */
  StyleDetail: { style: Style };
  /** Points and the ledger, reached from home or the account. */
  Loyalty: undefined;
};

/**
 * Staff tabs sit inside a stack so a barber can open a job from the diary.
 * The job screen is where the cut is actually worked.
 */
export type StaffStackParamList = {
  Tabs: undefined;
  Job: { id: string };
  /** Taking someone at the door: search, a cut, a barber, seated now. */
  WalkIn: undefined;
};

export type ClientTabParamList = {
  Home: undefined;
  Prices: undefined;
  Book: { serviceId?: string; styleId?: string } | undefined;
  Bookings: undefined;
  Profile: undefined;
};

/** Staff do sign in, and see a different app entirely. */
export type StaffTabParamList = {
  Diary: undefined;
  Desk: undefined;
  Earnings: undefined;
  Team: undefined;
  Account: undefined;
};

export type ClientStackProps<T extends keyof ClientStackParamList> =
  NativeStackScreenProps<ClientStackParamList, T>;

/**
 * Tab screens need to reach the stack above them to push the login route, so
 * their navigation prop is both.
 */
export type ClientTabProps<T extends keyof ClientTabParamList> =
  CompositeScreenProps<
    BottomTabScreenProps<ClientTabParamList, T>,
    NativeStackScreenProps<ClientStackParamList>
  >;

export type StaffStackProps<T extends keyof StaffStackParamList> =
  NativeStackScreenProps<StaffStackParamList, T>;

export type StaffTabProps<T extends keyof StaffTabParamList> =
  CompositeScreenProps<
    BottomTabScreenProps<StaffTabParamList, T>,
    NativeStackScreenProps<StaffStackParamList>
  >;
