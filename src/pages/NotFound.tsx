import { Button, Center, Stack, Text, Title } from "@mantine/core";
import { useNavigate } from "react-router-dom";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <Center h="100vh">
      <Stack align="center" gap="md">
        <Title order={1} size={80}>
          404
        </Title>

        <Title order={2}>Page Not Found</Title>

        <Text c="dimmed">Sorry, the page you're looking for doesn't exist.</Text>

        <Button onClick={() => navigate("/")}>Back to Home</Button>
      </Stack>
    </Center>
  );
};

export default NotFound;
