import LandingClient from "./components/LandingClient";
import { GameStructuredData } from "./components/StructuredData";

export const revalidate = 300;

export default function Page() {
  return (
    <>
      <GameStructuredData />
      <LandingClient />
    </>
  );
}
