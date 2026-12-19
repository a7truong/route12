export interface InventoryItemGrouppedDto {
  id: string;
  name: string;
  number: string | null | undefined;
  language: string;
  collectrId: string | null | undefined;
  slabGrader: string | null | undefined;
  slabGrade: string | null | undefined;
  averageCost: number;
  imageUrls: string[] | null | undefined;
  totalQuantity: number;
  earliestBuyDate: string | null | undefined;
  isSealed: boolean | null | undefined;
}

export interface InventoryItemGrouppedDtoForCart {
  id: string;
  inventoryItem: InventoryItemGrouppedDto;
}

export const isSlab = (c: InventoryItemGrouppedDto): boolean => {
  return (
    c.slabGrader !== null &&
    c.slabGrader !== undefined &&
    c.slabGrader !== "" &&
    c.slabGrade !== null &&
    c.slabGrade !== undefined &&
    c.slabGrade !== ""
  );
};

export const getLanguageColor = (language?: string | null): string => {
  switch (language) {
    case "EN":
      return "#2563EB";
    case "JP":
      return "#DB2777"; // Pink
    case "CN":
      return "#D97706"; // Amber
    case "KO":
      return "#16A34A"; // Green
    default:
      return "#64748B"; // Slate
  }
};
