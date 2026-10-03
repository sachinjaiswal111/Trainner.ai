/**
 * schema.js — Trainerr.ai Trainer Schema
 *
 * Structure-first schema.
 * Exact PostgreSQL constraints, indexes, normalization and storage details
 * can be finalized during the storage phase.
 *
 * FINALIZED DECISIONS
 *  - Schemas.md is the source of truth for trainer fields.
 *  - Trainer email is required during verification/onboarding.
 *  - WhatsApp is the primary notification channel.
 *  - Locations are canonical lookup entities.
 *  - Availability is stored as concrete availability slots.
 *  - Recurring availability is materialized into concrete slots for the next 2 months.
 *  - Availability uses only online/offline modes.
 *  - Online availability uses the canonical ONLINE city.
 *  - Offline availability stores the actual availability city.
 *  - Delivery modes and served locations are derived from availability.
 *  - At least one teachable training topic/skill is required for review submission.
 *  - No minimum experience duration is required; experience must have valid proof.
 *  - Experience proof is required for review submission.
 *  - References are private and include the referee's LinkedIn profile.
 *  - Teaching samples are optional; they are not a submission requirement.
 *  - Compensation contains only per_hour and per_day.
 *  - Compensation, references and private contact details are never public.
 *  - No college/client contact-sharing field is stored.
 */

const schema = {

    users: {
        id: "serial (PK)",
        is_trainer: "boolean",
        is_buyer: "boolean",
        email: "text (unique, nullable)",
        phone: "text (unique, nullable) — E.164: +<country><number>, no spaces",
        password: "text (bcrypt hash, nullable) — optional; auth is OTP-first",
        trainer_account_status: "enum('active','inactive','suspended','deactivated')",
        buyer_account_status: "enum('active','inactive','suspended','deactivated')",
        avatar_url: "text (nullable) — object-storage key/URL",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    admins: {
        id: "serial (PK)",
        email: "text (unique, not null)",
        name: "text (not null)",
        role_id: "integer (FK -> admin_roles.id, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    admin_roles: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainers: {
        user_id: "integer (PK, FK -> users.id)",
        slug: "text (unique, nullable)",
        first_name: "text (not null)",
        middle_name: "text (nullable)",
        last_name: "text (nullable)",
        headline: "text (nullable)",
        gender: "enum('male','female','other','prefer_not') (nullable)",
        date_of_birth: "date (nullable)",
        whatsapp_number: "text (unique, nullable) — E.164",
        whatsapp_same_as_phone: "boolean",
        onboarding_path: "enum('sales_led','self_serve') (not null)",
        onboarding_status:
            "enum('not_started','in_progress','completed') (not null, default 'not_started')",
        current_onboarding_step:
            "smallint (not null, default 1, CHECK 1 to 7) — single source of truth for progress; last completed step is derived: not_started → 0, in_progress → current_onboarding_step - 1, completed → 7",
        application_status:
            "enum('not_required','submitted','in_review','approved','rejected') (not null)",
        is_claimed: "boolean (not null)",
        claimed_at: "timestamptz (nullable)",
        is_live: "boolean (not null)",
        is_trainerrs_verified: "boolean (not null)",
        verified_at: "timestamptz (nullable)",
        verified_by_user_id: "integer (FK -> users.id, nullable)",
        identity_verified: "boolean (not null)",
        created_by_user_id: "integer (FK -> users.id, nullable)",
        source_resume_key: "text (nullable) — object-storage key",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
        last_active_at: "timestamptz (nullable)",
},

    enum_languages: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_languages_spoken: {
        id: "serial (PK)",
        trainer_id: "integer (FK -> trainers.user_id, not null)",
        language_id: "integer (FK -> enum_languages.id, not null)",
        proficiency_level: "enum('low','basic','proficient') (nullable)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_languages_instruction: {
        id: "serial (PK)",
        trainer_id: "integer (FK -> trainers.user_id, not null)",
        language_id: "integer (FK -> enum_languages.id, not null)",
        proficiency_level: "enum('low','basic','proficient') (nullable)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_companies: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        logo_url: "text (nullable)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_company_sectors: {
        id: "serial (PK)",
        company_id: "integer (FK -> enum_companies.id, not null)",
        sector_id: "integer (FK -> strict_enum_sectors.id, not null)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_designations: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_skills: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_skills: {
        id: "serial (PK)",
        trainer_id: "integer (FK -> trainers.user_id, not null)",
        skill_id: "integer (FK -> enum_skills.id, not null)",
        proficiency_level: "smallint (not null) — CHECK between 1 and 5",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    strict_enum_sectors: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    strict_enum_employment_types: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_cities: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        normalized_name: "text (unique, not null)",
        state_id: "integer (FK -> strict_enum_states.id, not null)",
        lat: "integer (not null)",
        long: "integer (not null)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    strict_enum_states: {
        id: "serial (PK)",
        name: "text (not null)",
        country_id: "integer (FK -> strict_enum_countries.id, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    strict_enum_countries: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_work_experiences: {
        id: "serial (PK)",
        trainer_id: "integer (FK -> trainers.user_id, not null)",
        company_id: "integer (FK -> enum_companies.id, not null)",
        designation_id: "integer (FK -> enum_designations.id, not null)",
        role_category:
            "enum('industry','training','academic','other') (not null)",
        employment_type_id:
            "integer (FK -> strict_enum_employment_types.id, not null)",
        city_id: "integer (FK -> enum_cities.id, not null)",
        start_date: "date (not null)",
        end_date: "date (nullable)",
        is_ongoing: "boolean (not null)",
        description: "text (nullable)",
        display_order: "integer (not null, default 0)",
        certificate_url: "text (nullable) — object-storage key/URL",
        is_verified: "boolean (not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_work_skills: {
        id: "serial (PK)",
        work_experience_id:
            "integer (FK -> trainer_work_experiences.id, not null)",
        trainer_skill_id:
            "integer (FK -> trainer_skills.id, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_educations: {
        id: "serial (PK)",
        trainer_id: "integer (FK -> trainers.user_id, not null)",
        degree_type_id: "integer (FK -> enum_degree_types.id, not null)",
        field_of_study_id:
            "integer (FK -> enum_fields_of_study.id, not null)",
        specialization_id:
            "integer (FK -> enum_specializations.id, nullable)",
        institution_id:
            "integer (FK -> enum_institutions.id, not null)",
        start_date: "date (not null)",
        end_date: "date (nullable)",
        is_ongoing: "boolean (not null)",
        percentage: "numeric (nullable)",
        display_order: "integer (not null, default 0)",
        certificate_url:
            "text (nullable) — object-storage key/URL",
        is_verified: "boolean (not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_educational_skills: {
        id: "serial (PK)",
        education_id:
            "integer (FK -> trainer_educations.id, not null)",
        trainer_skill_id:
            "integer (FK -> trainer_skills.id, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_degree_types: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_fields_of_study: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_specializations: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_institutions: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        logo_url: "text (nullable)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_certifications: {
        id: "serial (PK)",
        trainer_id: "integer (FK -> trainers.user_id, not null)",
        certification_id:
            "integer (FK -> enum_certifications.id, not null)",
        issuer_id: "integer (FK -> enum_issuers.id, not null)",
        issue_date: "date (not null)",
        expiry_date: "date (nullable)",
        does_expire: "boolean (not null)",
        url: "text (nullable)",
        is_verified: "boolean (not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_certification_skills: {
        id: "serial (PK)",
        certification_id:
            "integer (FK -> trainer_certifications.id, not null)",
        trainer_skill_id:
            "integer (FK -> trainer_skills.id, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_certifications: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_issuers: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        logo_url: "text (nullable)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_achievements: {
        id: "serial (PK)",
        trainer_id: "integer (FK -> trainers.user_id, not null)",
        title: "text (not null)",
        description: "text (nullable)",
        date_of_achievement: "date (nullable)",
        url: "text (nullable)",
        is_verified: "boolean (not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_achievement_skills: {
        id: "serial (PK)",
        trainer_achievement_id:
            "integer (FK -> trainer_achievements.id, not null)",
        trainer_skill_id:
            "integer (FK -> trainer_skills.id, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_training_topics: {
        id: "serial (PK)",
        trainer_id: "integer (FK -> trainers.user_id, not null)",
        trainer_skill_id:
            "integer (FK -> trainer_skills.id, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_audiences: {
        id: "serial (PK)",
        trainer_id: "integer (FK -> trainers.user_id, not null)",
        audience_level:
            "text (not null) — K-12 | UG | PG | Working professionals",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    /*
     * Availability is the single source of truth for delivery modes
     * and served locations.
     *
     * Recurring availability entered by the trainer is materialized into
     * concrete availability slots for the next 2 months.
     */
    trainer_availability_slots: {
        id: "serial (PK)",
        trainer_id: "integer (FK -> trainers.user_id, not null)",

        // Online slots reference the canonical ONLINE city row.
        // Offline slots reference the actual city of that slot.
        city_id:
            "integer (FK -> enum_cities.id, not null)",

        mode_id:
            "integer (FK -> strict_enum_delivery_modes.id, not null)",

        max_hours: "integer (nullable)",

        start_time: "timestamptz (not null)",
        end_time: "timestamptz (not null)",

        specific_latitude:
            "numeric (nullable) — future use",

        specific_longitude:
            "numeric (nullable) — future use",

        specific_radius_in_km:
            "numeric (nullable) — future use",

        created_at:
            "timestamptz (not null, default now)",

        updated_at:
            "timestamptz (not null, default now)",
    },

    strict_enum_delivery_modes: {
        id: "serial (PK)",
        name: "text (unique, not null) — online | offline",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    /*
     * Optional proof / portfolio materials.
     * Teaching sample is NOT a submission requirement.
     */
    trainer_demo_materials: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, not null)",
        title: "text (not null)",
        url: "text (not null) — object-storage key/URL",
        material_type_id:
            "integer (FK -> strict_enum_url_material_type.id, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    strict_enum_url_material_type: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    /*
     * Proof of trainer experience.
     * At least one valid proof is required before submission for review.
     */
    trainer_experience_proofs: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, not null)",
        proof_type: "text (not null)",
        title: "text (nullable)",
        issuing_organization: "text (nullable)",
        url: "text (not null) — object-storage key/URL",
        description: "text (nullable)",
        is_verified: "boolean (not null)",
        verified_at: "timestamptz (nullable)",
        verified_by_user_id:
            "integer (FK -> users.id, nullable)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    /*
     * Private references.
     * LinkedIn is collected for the referee and is never public.
     */
    trainer_references: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, not null)",
        name: "text (not null)",
        designation: "text (nullable)",
        institution: "text (nullable)",
        linkedin_url: "text (nullable) — private",
        email: "text (nullable) — private",
        phone: "text (nullable) — private",
        relationship: "text (nullable) — private",
        is_contactable: "boolean (not null)",
        verification_status: "text (not null)",
        verified_at: "timestamptz (nullable)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_trainings_delivered: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, not null)",
        is_delivered_at_institute: "boolean (not null)",
        is_delivered_at_company: "boolean (not null)",
        institution_id:
            "integer (FK -> enum_institutions.id, nullable)",
        company_id:
            "integer (FK -> enum_companies.id, nullable)",
        title: "text (not null)",
        start_date: "date (not null)",
        end_date: "date (nullable)",
        is_ongoing: "boolean (not null)",
        mode_id:
            "integer (FK -> strict_enum_delivery_modes.id, not null)",
        description: "text (nullable)",
        number_of_students: "integer (not null)",
        is_verified: "boolean (not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_trainings_delivered_urls: {
        id: "serial (PK)",
        training_delivery_id:
            "integer (FK -> trainer_trainings_delivered.id, not null)",
        url: "text (not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    /*
     * Private contact information.
     * No college/client contact-sharing toggle is stored.
     */
    trainer_contact_details: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, not null)",
        type: "enum('email','phone') (not null)",
        value: "text (not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_profile_links: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, not null)",
        url: "text (not null)",
        profile_link_type_id:
            "integer (FK -> enum_profile_link_type.id, not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    enum_profile_link_type: {
        id: "serial (PK)",
        name: "text (unique, not null)",
        is_admin_approved: "boolean (not null, default false)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_resume_links: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, not null)",
        url: "text (not null) — object-storage key/URL",
        is_current: "boolean (not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    /*
     * Private compensation.
     * ONLY per-hour and per-day are stored.
     */
    trainer_expected_compensation: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, unique, not null)",
        per_hour: "numeric (nullable)",
        per_day: "numeric (nullable)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_stats: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, unique, not null)",
        total_sessions_delivered:
            "integer (nullable) — self-declared raw number",
        total_students_trained:
            "integer (nullable) — self-declared raw number",
        stats_verified: "boolean (not null)",
        created_at: "timestamptz (not null, default now)",
        updated_at: "timestamptz (not null, default now)",
    },

    trainer_account_logs: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, not null)",
        event_type: "text (not null)",
        event_data: "jsonb (nullable)",
        created_at: "timestamptz (not null, default now)",
    },

    trainer_verification_logs: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, not null)",
        verification_type: "text (not null)",
        status: "text (not null)",
        notes: "text (nullable)",
        verified_by_user_id:
            "integer (FK -> users.id, nullable)",
        created_at: "timestamptz (not null, default now)",
    },

    trainer_admin_creation_logs: {
        id: "serial (PK)",
        trainer_id:
            "integer (FK -> trainers.user_id, not null)",
        admin_id:
            "integer (FK -> admins.id, not null)",
        source: "text (not null)",
        created_at: "timestamptz (not null, default now)",
    },
};

if (typeof module !== "undefined" && module.exports) {
    module.exports = schema;
}
