
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

const supabase =
  supabaseUrl && supabaseSecretKey
    ? createClient(supabaseUrl, supabaseSecretKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;

const categories = [
  "Startup",
  "MSME / Established Business",
  "Student Startup",
  "Student Project",
  "Research / Academic Project",
  "Individual Innovator",
  "Other",
];

const stages = [
  "Ideation (Concept Stage)",
  "Prototype Development",
  "Proof of Concept (PoC)",
  "MVP Developed",
  "Early Traction (Initial Users / Customers)",
  "Revenue Generating",
  "Established / Scaling Business",
];

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  try {
    // Check database configuration
    if (!supabase) {
      return NextResponse.json(
        { error: "Server database configuration is missing." },
        { status: 500 }
      );
    }

    const body = await request.json();

    // Prepare registration data
    const registration = {
      venture_name: clean(body.ventureName),
      venture_category: clean(body.ventureCategory),
      venture_domain: clean(body.ventureDomain),
      venture_description: clean(body.ventureDescription),
      venture_stage: clean(body.ventureStage),
      showcase_description: clean(body.showcaseDescription),
      website: clean(body.website) || null,
      social_link: clean(body.socialLink) || null,
      venture_location: clean(body.ventureLocation),
      contact_person: clean(body.contactPerson),
      designation: clean(body.designation) || null,
      phone: clean(body.phone),
      alternate_phone: clean(body.alternatePhone) || null,
      email: clean(body.email).toLowerCase(),
      additional_information:
        clean(body.additionalInformation) || null,
    };

    // STEP 1: Required field validation
    const requiredFields = [
      registration.venture_name,
      registration.venture_category,
      registration.venture_domain,
      registration.venture_description,
      registration.venture_stage,
      registration.showcase_description,
      registration.venture_location,
      registration.contact_person,
      registration.phone,
      registration.email,
    ];

    if (requiredFields.some((field) => !field)) {
      return NextResponse.json(
        { error: "Please complete all required fields." },
        { status: 400 }
      );
    }

    // STEP 2: Category validation
    if (!categories.includes(registration.venture_category)) {
      return NextResponse.json(
        { error: "Invalid venture category." },
        { status: 400 }
      );
    }

    // STEP 3: Stage validation
    if (!stages.includes(registration.venture_stage)) {
      return NextResponse.json(
        { error: "Invalid venture stage." },
        { status: 400 }
      );
    }

    // STEP 4: Email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registration.email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // STEP 5: Phone validation
    if (!/^\d{10}$/.test(registration.phone)) {
      return NextResponse.json(
        { error: "Phone number must contain 10 digits." },
        { status: 400 }
      );
    }

    if (
      registration.alternate_phone &&
      !/^\d{10}$/.test(registration.alternate_phone)
    ) {
      return NextResponse.json(
        { error: "Alternate phone number must contain 10 digits." },
        { status: 400 }
      );
    }

    // STEP 6: URL validation
    for (const url of [registration.website, registration.social_link]) {
      if (url) {
        try {
          new URL(url);
        } catch {
          return NextResponse.json(
            { error: "Please enter valid website and social links." },
            { status: 400 }
          );
        }
      }
    }

    // STEP 7: Save registration in Supabase
    const { data: savedRegistration, error } = await supabase
      .from("innovation_mela_registrations")
      .insert(registration)
      .select("*")
      .single();

    if (error || !savedRegistration) {
      console.error("Supabase insertion error:", error);

      return NextResponse.json(
        { error: "Unable to submit registration. Please try again." },
        { status: 500 }
      );
    }

    // STEP 8: Synchronise registration with Google Sheets
    let sheetsSynced = false;

    const attemptNumber =
      (savedRegistration.sheets_sync_attempts ?? 0) + 1;

    try {
      const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
      const scriptSecret = process.env.GOOGLE_APPS_SCRIPT_SECRET;

      if (!scriptUrl || !scriptSecret) {
        throw new Error(
          "Google Apps Script environment variables are missing."
        );
      }

      const sheetsResponse = await fetch(scriptUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          secret: scriptSecret,
          registration: savedRegistration,
        }),
        redirect: "follow",
        cache: "no-store",
      });

      const sheetsResult = await sheetsResponse.json();

      if (!sheetsResponse.ok || !sheetsResult.success) {
        throw new Error(
          sheetsResult.error || "Google Sheets sync failed."
        );
      }

      // Google Sheets sync succeeded.
      sheetsSynced = true;

      const { error: updateError } = await supabase
        .from("innovation_mela_registrations")
        .update({
          sheets_synced: true,
          sheets_synced_at: new Date().toISOString(),
          sheets_sync_attempts: attemptNumber,
          sheets_sync_error: null,
        })
        .eq("id", savedRegistration.id);

      if (updateError) {
        console.error(
          "Sync status update error:",
          updateError
        );
      } else {
        console.log("Google Sheets sync successful.");
      }

    } catch (sheetsError) {
      const errorMessage =
        sheetsError instanceof Error
          ? sheetsError.message
          : "Unknown Google Sheets sync error.";

      console.error(
        "Google Sheets sync error:",
        errorMessage
      );

      // Record failed sync attempt in Supabase.
      try {
        const { error: trackingError } = await supabase
          .from("innovation_mela_registrations")
          .update({
            sheets_synced: false,
            sheets_sync_attempts: attemptNumber,
            sheets_sync_error: errorMessage,
          })
          .eq("id", savedRegistration.id);

        if (trackingError) {
          console.error(
            "Failed to record sync failure:",
            trackingError
          );
        }
      } catch (trackingException) {
        console.error(
          "Sync failure tracking exception:",
          trackingException
        );
      }
    }

    // STEP 9: Return successful registration response.
    // Registration remains successful even if Sheets sync fails.
    return NextResponse.json(
      {
        message: "Registration submitted successfully.",
        sheetsSynced,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Registration API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
