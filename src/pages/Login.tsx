import { useState, type SubmitEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Container, Input, PasswordInput, LoadingOverlay, Flex } from "@mantine/core";
import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { authService } from "../services/authService";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (await authService.login({ email, password })) {
        navigate("/admin");
        return;
      }
      throw new Error("Login failed.");
    } catch {
      setError("Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const VisibilityIcon = ({ reveal }: { reveal: boolean }) =>
    reveal ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />;

  return (
    <Flex justify="center" align="center" mih="100vh">
      <Container size="md" py="xl" w="90%">
        <LoadingOverlay visible={loading} />

        <div>
          <h2>Admin Portal</h2>

          {error && <p style={{ color: "red" }}>{error}</p>}
          <Container mt={50}>
            <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <Input
                id="username"
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Username"
              />

              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Password"
                visibilityToggleIcon={VisibilityIcon}
              />

              <Button type="submit" disabled={loading} style={{ padding: "8px", cursor: "pointer" }}>
                Login
              </Button>
            </form>
          </Container>
        </div>
      </Container>
    </Flex>
  );
}
