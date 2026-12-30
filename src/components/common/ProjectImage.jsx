import { coverImageProps } from '../../data/projectCovers';

export default function ProjectImage({ src, sizes, alt, ...props }) {
  const { avifSrcSet, ...imageProps } = coverImageProps(src);
  const image = (
    <img src={src} alt={alt} decoding="async" {...imageProps} sizes={imageProps.srcSet ? sizes : undefined} {...props} />
  );

  if (!avifSrcSet) return image;
  return (
    <picture>
      <source type="image/avif" srcSet={avifSrcSet} sizes={sizes} />
      {image}
    </picture>
  );
}
