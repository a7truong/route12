import {
  Modal,
  SimpleGrid,
  Paper,
  Group,
  Box,
  Text,
  Divider,
  Stack,
  Badge,
  Container,
  Button,
  type ModalProps,
} from "@mantine/core";
import { TrashSimpleIcon } from "@phosphor-icons/react";
import dayjs from "dayjs";
import { FallbackImage } from "./FallbackImageProps";
import {
  isSlab,
  getLanguageColor,
  type InventoryItemGrouppedDto,
  type InventoryItemGrouppedDtoForCart,
} from "../models/InventoryItemGrouppedDto";
import { finalFallbackImageUrl } from "../constants/system";
import "./InventoryItemsCartModal.scss";

interface InventoryItemsCartModalProps extends ModalProps {
  cartItems: InventoryItemGrouppedDtoForCart[];
  onCartChange: (updatedCart: InventoryItemGrouppedDtoForCart[]) => void;
}

const InventoryItemsCartModal = ({ cartItems, onCartChange, ...modalProps }: InventoryItemsCartModalProps) => {
  const dollarFormatter = new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    trailingZeroDisplay: "stripIfInteger",
  });

  const handleClearCart = () => {
    onCartChange([]);
    modalProps.onClose();
  };

  const handleRemoveFromCart = (id: string) => {
    const newCart = cartItems.filter((c) => c.id != id);
    onCartChange(newCart);

    if (newCart.length == 0) {
      modalProps.onClose();
    }
  };

  const isSealedItem = (item: InventoryItemGrouppedDto): boolean => {
    return item.isSealed ?? false;
  };

  const isRawItem = (item: InventoryItemGrouppedDto): boolean => {
    return !isSealedItem(item) && !isSlab(item);
  };

  return (
    <Modal {...modalProps}>
      {cartItems.length <= 0 && (
        <Container mt="xs" mb="xs">
          <Group display="flex" align="center" justify="center">
            Cart is Empty
          </Group>
        </Container>
      )}
      {cartItems.length > 0 && (
        <>
          <Paper shadow="xl" radius="xl" p={{ base: "xs", md: "lg" }} className="cart-modal-paper">
            <Container p="md" mt="xs">
              <Button
                onClick={handleClearCart}
                variant="light"
                radius="xl"
                fullWidth
                leftSection={<TrashSimpleIcon size={20} />}
                mb={30}
              >
                Clear Cart
              </Button>
              <Group display="flex" align="center" justify="center">
                <Box>
                  <Text c="dimmed" fz={{ base: "xs", md: "md" }} style={{ textAlign: "center" }}>
                    Raw
                  </Text>
                  <Text fw={700} fz="sm" style={{ textAlign: "center" }}>
                    {cartItems.reduce((sum, item) => sum + (isRawItem(item.inventoryItem) ? 1 : 0), 0)}
                  </Text>
                </Box>

                <Divider orientation="vertical" mx={{ base: "xs", md: "md", lg: "xl" }} />

                <Box>
                  <Text c="dimmed" fz={{ base: "xs", md: "md" }} style={{ textAlign: "center" }}>
                    Slabs
                  </Text>
                  <Text fw={700} fz="sm" style={{ textAlign: "center" }}>
                    {cartItems.reduce((sum, item) => sum + (isSlab(item.inventoryItem) ? 1 : 0), 0)}
                  </Text>
                </Box>

                <Divider orientation="vertical" mx={{ base: "xs", md: "md", lg: "xl" }} />

                <Box>
                  <Text c="dimmed" fz={{ base: "xs", md: "md" }} style={{ textAlign: "center" }}>
                    Sealed
                  </Text>
                  <Text fw={700} fz="sm" style={{ textAlign: "center" }}>
                    {cartItems.reduce((sum, item) => sum + (isSealedItem(item.inventoryItem) ? 1 : 0), 0)}
                  </Text>
                </Box>
              </Group>
              <Group display="flex" align="center" justify="center" mt={20}>
                <Box>
                  <Text c="dimmed" fz={{ base: "sm", md: "sm" }} style={{ textAlign: "center" }}>
                    Total Cost
                  </Text>
                  <Text fw={700} fz="sm" style={{ textAlign: "center" }}>
                    {dollarFormatter.format(cartItems.reduce((sum, item) => sum + item.inventoryItem.averageCost, 0))}
                  </Text>
                </Box>
              </Group>
            </Container>
            <Paper shadow="xl" radius="xl" p={{ base: "xs", md: "lg" }} withBorder className="cart-modal-paper">
              <SimpleGrid cols={1} spacing="md" mt={20}>
                {cartItems.map((c) => (
                  <Paper p="md" mt="xs" radius="xl" shadow="xs" key={c.id} className="card-inventory-item-cart">
                    <Box className="image">
                      <FallbackImage
                        key={c.id}
                        sources={[...(c.inventoryItem.imageUrls ?? []), finalFallbackImageUrl]}
                        w={{ base: 40, md: 60 }}
                        h="auto"
                        loading="lazy"
                      />
                    </Box>
                    <Stack className="details" gap="md">
                      <Group display="flex" align="center" justify="center" className="title">
                        <Badge fz="xs" bg={getLanguageColor(c.inventoryItem.language)}>
                          {c.inventoryItem.language}
                        </Badge>
                        <Text fw={600} fz={{ base: "sm", md: "sm" }}>
                          {c.inventoryItem.name} {c.inventoryItem.number}
                        </Text>
                      </Group>

                      <Group className="sub-detail-group" gap={0}>
                        <Box>
                          <Text c="dimmed" fz={{ base: "xs", md: "sm" }} style={{ textAlign: "center" }}>
                            Cost
                          </Text>
                          <Text fw={700} fz={{ base: "xs", md: "sm" }} style={{ textAlign: "center" }}>
                            {dollarFormatter.format(c.inventoryItem.averageCost)}
                          </Text>
                        </Box>

                        {isSlab(c.inventoryItem) && (
                          <>
                            <Divider orientation="vertical" mx={{ base: "xs", md: "md", lg: "xl" }} />

                            <Box>
                              <Text c="dimmed" fz={{ base: "xs", md: "sm" }} style={{ textAlign: "center" }}>
                                {c.inventoryItem.slabGrader}
                              </Text>
                              <Text fw={700} fz={{ base: "xs", md: "sm" }} style={{ textAlign: "center" }}>
                                {c.inventoryItem.slabGrade}
                              </Text>
                            </Box>
                          </>
                        )}
                      </Group>

                      {c.inventoryItem.earliestBuyDate && (
                        <Group className="sub-detail-group" gap={0}>
                          <Text c="dimmed" fz={{ base: "xs", md: "md" }}>
                            Earliest Buy &nbsp;
                          </Text>
                          <Text fz={{ base: "xs", md: "md" }}>
                            {dayjs(c.inventoryItem.earliestBuyDate).format("MMM D/YY")}
                          </Text>
                        </Group>
                      )}

                      <Group w="100%" gap="xs" wrap="nowrap">
                        <Button
                          onClick={() => handleRemoveFromCart(c.id)}
                          variant="light"
                          radius="xl"
                          fullWidth
                          leftSection={<TrashSimpleIcon size={20} />}
                        >
                          Remove
                        </Button>
                      </Group>
                    </Stack>
                  </Paper>
                ))}
              </SimpleGrid>
            </Paper>
          </Paper>
        </>
      )}
    </Modal>
  );
};

export default InventoryItemsCartModal;
