import React from 'react';

export default function ResourceCover({ image, crop, alt, loading }) {
  if (!image || !image.startsWith('https://')) return null;
  return <div className="aspect-[3/4] w-full overflow-hidden bg-white">
    <img src={image} alt={alt} loading={loading} referrerPolicy="no-referrer"
      className={'size-full ' + (crop ? 'object-cover' : 'object-contain')}
      style={crop ? { objectPosition: crop.x + '% ' + crop.y + '%', transformOrigin: crop.x + '% ' + crop.y + '%', transform: 'scale(' + crop.zoom + ')' } : undefined} />
  </div>;
}
