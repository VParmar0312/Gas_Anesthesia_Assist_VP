/** The first code of the app. S-821: the gate comes before the router loads a page, so that no error passes it. */
import "./services/crashGate";
import "expo-router/entry";
