import { PButton, PHeading, PText } from "@porsche-design-system/components-react";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <PHeading tag="h1" size="xl">
        Fiber Ticket Desk
      </PHeading>
      <PText color="contrast-medium">Fiber service ticket management</PText>
      <PButton type="button">Check integration</PButton>
    </main>
  );
}
