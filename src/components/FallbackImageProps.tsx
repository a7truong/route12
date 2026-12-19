import { useState } from "react";
import { Image, type ImageProps } from "@mantine/core";

interface FallbackImageProps extends Omit<ImageProps, "src"> {
  sources: string[];
  loading?: "eager" | "lazy";
}

export function FallbackImage({ sources, ...props }: FallbackImageProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleError = () => {
    if (currentIndex < sources.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  return <Image src={sources[currentIndex]} onError={handleError} {...props} />;
}
