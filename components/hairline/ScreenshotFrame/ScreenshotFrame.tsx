import { getImageProps } from "next/image";
import { preload } from "react-dom";

import {
  ScreenshotWindow,
  type ScreenshotWindowProps,
} from "components/hairline/ScreenshotFrame/ScreenshotWindow";

export interface ScreenshotFrameProps extends Omit<ScreenshotWindowProps, "image"> {
  src: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
}

/**
 * Resolves the optimized image on the server, so the browser gets plain <img> attributes instead
 * of the image component's code.
 */
export const ScreenshotFrame = ({
  src,
  alt,
  priority = false,
  sizes = "(max-width: 760px) 100vw, 60vw",
  ...frame
}: ScreenshotFrameProps) => {
  const { props: image } = getImageProps({
    src,
    alt,
    width: frame.width,
    height: frame.height,
    sizes,
    priority,
  });
  if (priority && image.src) {
    preload(image.src, { as: "image", imageSrcSet: image.srcSet, imageSizes: image.sizes });
  }
  return <ScreenshotWindow image={image} {...frame} />;
};
