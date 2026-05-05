import { relations } from "drizzle-orm";
import { people } from "./people";
import { organizations } from "./organizations";
import { appUsers } from "./rbac";
import { calls } from "./calls";
import { enrollments, programs } from "./programs";

export const peopleRelations = relations(people, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [people.organizationId],
    references: [organizations.id],
  }),
  owner: one(appUsers, {
    fields: [people.ownerId],
    references: [appUsers.id],
  }),
  calls: many(calls),
  enrollments: many(enrollments),
}));

export const organizationsRelations = relations(organizations, ({ many }) => ({
  people: many(people),
}));

export const callsRelations = relations(calls, ({ one }) => ({
  person: one(people, {
    fields: [calls.personId],
    references: [people.id],
  }),
  setter: one(appUsers, {
    fields: [calls.setterId],
    references: [appUsers.id],
    relationName: "call_setter",
  }),
  closer: one(appUsers, {
    fields: [calls.closerId],
    references: [appUsers.id],
    relationName: "call_closer",
  }),
}));

export const enrollmentsRelations = relations(enrollments, ({ one }) => ({
  person: one(people, {
    fields: [enrollments.personId],
    references: [people.id],
  }),
  program: one(programs, {
    fields: [enrollments.programId],
    references: [programs.id],
  }),
}));

export const programsRelations = relations(programs, ({ many }) => ({
  enrollments: many(enrollments),
}));
