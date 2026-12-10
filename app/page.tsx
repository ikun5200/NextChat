import { Home } from "./components/home";
import { PasswordGate } from "./components/password-gate";

export default function App() {
  return (
    <PasswordGate>
      <Home />
    </PasswordGate>
  );
}
