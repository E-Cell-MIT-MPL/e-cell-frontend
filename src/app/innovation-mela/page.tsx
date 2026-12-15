
import HomeNavbar from "@/components/home/HomeNavbar";
import InnovationMelaForm from "./InnovationMelaForm";
import styles from "./innovation-mela.module.css";

export default function InnovationMelaPage() {
  return (
    <main className={styles.page}>
      <HomeNavbar />

      <section className={styles.wrapper}>
        <div className={styles.heading}>
          <span className={styles.eyebrow}>E-CELL MIT MANIPAL</span>
          <h1>Innovation Mela 2027</h1>
          <p>
            Showcase your venture, connect with innovators, and bring your
            ideas to life.
          </p>
        </div>

        <InnovationMelaForm />
      </section>
    </main>
  );
}
