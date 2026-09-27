import { foreignKey, index, integer, numeric, pgTable, serial, timestamp } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { enumCities } from "./locations";
import { strictEnumDeliveryModes } from "./lookups";
import { trainers } from "./trainers";

// Availability is the single source of truth for delivery modes and served
// locations. Recurring availability entered by the trainer is materialized
// into concrete slots for the next 2 months.
export const trainerAvailabilitySlots = pgTable(
  "trainer_availability_slots",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    // Online slots reference the canonical ONLINE city row.
    // Offline slots reference the actual city of that slot.
    cityId: integer("city_id").notNull(),
    modeId: integer("mode_id").notNull(),
    maxHours: integer("max_hours"),
    startTime: timestamp("start_time", { withTimezone: true }).notNull(),
    endTime: timestamp("end_time", { withTimezone: true }).notNull(),
    // Future use.
    specificLatitude: numeric("specific_latitude"),
    specificLongitude: numeric("specific_longitude"),
    specificRadiusInKm: numeric("specific_radius_in_km"),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_availability_slots_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_availability_slots_city_id", columns: [t.cityId], foreignColumns: [enumCities.id] }),
    foreignKey({ name: "fk_trainer_availability_slots_mode_id", columns: [t.modeId], foreignColumns: [strictEnumDeliveryModes.id] }),
    index("idx_trainer_availability_slots_trainer_id_start_time").on(t.trainerId, t.startTime),
    index("idx_trainer_availability_slots_city_id").on(t.cityId),
    index("idx_trainer_availability_slots_mode_id").on(t.modeId),
  ],
);
