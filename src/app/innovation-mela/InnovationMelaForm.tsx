
"use client";

import { useState } from "react";
import styles from "./innovation-mela.module.css";

const categories = [
  "Startup",
  "Student Startup",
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

const initialForm = {
  ventureName: "",
  ventureCategory: "",
  ventureDomain: "",
  ventureDescription: "",
  ventureStage: "",
  showcaseDescription: "",
  website: "",
  socialLink: "",
  ventureLocation: "",
  contactPerson: "",
  designation: "",
  phone: "",
  alternatePhone: "",
  email: "",
  additionalInformation: "",
};

export default function InnovationMelaForm() {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  function handleChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setStatus("");
    setIsSuccess(false);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    setIsSubmitting(true);
    setStatus("");
    setIsSuccess(false);

    try {
      const response = await fetch("/api/innovation-mela", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Registration failed.");
      }

      setIsSuccess(true);
      setStatus(
        "Your Innovation Mela registration has been submitted successfully!"

      );

      setForm(initialForm);
    } catch (error) {
      setIsSuccess(false);
      setStatus(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.section}>
        <h2>01. Venture Information</h2>
        <p className={styles.sectionDescription}>
          Tell us about your venture and what you intend to showcase.
        </p>

        <div className={styles.field}>
          <label htmlFor="ventureName">Venture Name *</label>
          <input
            id="ventureName"
            name="ventureName"
            value={form.ventureName}
            onChange={handleChange}
            placeholder="Enter your venture name"
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="ventureCategory">Venture Category *</label>
          <select
            id="ventureCategory"
            name="ventureCategory"
            value={form.ventureCategory}
            onChange={handleChange}
            required
          >
            <option value="">Select a category</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="ventureDomain">Venture Domain *</label>
          <input
            id="ventureDomain"
            name="ventureDomain"
            value={form.ventureDomain}
            onChange={handleChange}
            placeholder="e.g. AI, Healthcare, Sustainability"
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="ventureDescription">Describe Your Venture *</label>
          <textarea
            id="ventureDescription"
            name="ventureDescription"
            value={form.ventureDescription}
            onChange={handleChange}
            placeholder="Describe the problem, solution and your venture..."
            rows={4}
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="ventureStage">Current Stage of Your Venture *</label>
          <select
            id="ventureStage"
            name="ventureStage"
            value={form.ventureStage}
            onChange={handleChange}
            required
          >
            <option value="">Select current stage</option>
            {stages.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="showcaseDescription">
            What Will You Be Showcasing at Innovation Mela? *
          </label>
          <textarea
            id="showcaseDescription"
            name="showcaseDescription"
            value={form.showcaseDescription}
            onChange={handleChange}
            placeholder="Describe your product, prototype, service or demonstration..."
            rows={4}
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="website">Website / Online Presence</label>
          <input
            id="website"
            name="website"
            type="url"
            value={form.website}
            onChange={handleChange}
            placeholder="https://example.com"
          />
          <span className={styles.optional}>Optional</span>
        </div>

        <div className={styles.field}>
          <label htmlFor="socialLink">Social Media / LinkedIn Link</label>
          <input
            id="socialLink"
            name="socialLink"
            type="url"
            value={form.socialLink}
            onChange={handleChange}
            placeholder="https://linkedin.com/..."
          />
          <span className={styles.optional}>Optional</span>
        </div>

        <div className={styles.field}>
          <label htmlFor="ventureLocation">Where Is Your Venture Based? *</label>
          <input
            id="ventureLocation"
            name="ventureLocation"
            value={form.ventureLocation}
            onChange={handleChange}
            placeholder="City, State, Country"
            required
          />
        </div>
      </div>

      <div className={styles.divider} />

      <div className={styles.section}>
        <h2>02. Contact Information</h2>
        <p className={styles.sectionDescription}>
          Provide the details of the primary person we should contact.
        </p>

        <div className={styles.field}>
          <label htmlFor="contactPerson">Primary Contact Person *</label>
          <input
            id="contactPerson"
            name="contactPerson"
            value={form.contactPerson}
            onChange={handleChange}
            placeholder="Full name"
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="designation">Designation / Role</label>
          <input
            id="designation"
            name="designation"
            value={form.designation}
            onChange={handleChange}
            placeholder="e.g. Founder, Co-founder"
          />
          <span className={styles.optional}>Optional</span>
        </div>

        <div className={styles.field}>
          <label htmlFor="phone">Phone Number *</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{10}"
            maxLength={10}
            value={form.phone}
            onChange={handleChange}
            placeholder="10-digit phone number"
            title="Enter a 10-digit phone number"
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="alternatePhone">Alternate Contact Number</label>
          <input
            id="alternatePhone"
            name="alternatePhone"
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{10}"
            maxLength={10}
            value={form.alternatePhone}
            onChange={handleChange}
            placeholder="10-digit phone number"
          />
          <span className={styles.optional}>Optional</span>
        </div>

        <div className={styles.field}>
          <label htmlFor="email">Email Address *</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="name@example.com"
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="additionalInformation">
            Any Additional Information?
          </label>
          <textarea
            id="additionalInformation"
            name="additionalInformation"
            value={form.additionalInformation}
            onChange={handleChange}
            placeholder="Anything else you would like us to know..."
            rows={3}
          />
          <span className={styles.optional}>Optional</span>
        </div>
      </div>

      <button
        className={styles.submitButton}
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Submitting..." : "Submit Registration"}
      </button>

      {status && (
        <p
          className={styles.status}
          role="status"
          aria-live="polite"
          style={{
            color: isSuccess ? "#16a34a" : "#dc2626",
          }}
        >
          {status}
        </p>
      )}
            {isSuccess && (
        <p className={styles.privacyNote}>
          Submission of this form does not guarantee or confirm stall allocation at Innovation Mela.
          All registrations will be reviewed by the E-Cell MIT Manipal team, and selected ventures
          will be contacted directly with further details regarding their participation.
        </p>
      )}

      <p className={styles.privacyNote}>
        Please ensure that the information provided is accurate.
      </p>
    </form>
  );
}
