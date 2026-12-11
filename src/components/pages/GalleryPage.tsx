import { motion, AnimatePresence } from 'motion/react';
import { X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { getPublicGallery, type GalleryImage, type GalleryVideo, type GalleryYearGroup } from '../../lib/api';
import '../../styles/pages/GalleryPage.css';

const ALL_CATEGORY = 'all';

export function GalleryPage() {
  const [selectedImage, setSelectedImage] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [gallery, setGallery] = useState<GalleryYearGroup[]>([]);
  const [galleryYears, setGalleryYears] = useState<number[]>([]);
  const [videos, setVideos] = useState<GalleryVideo[]>([]);
  const [galleryEnabled, setGalleryEnabled] = useState(true);
  const [videosEnabled, setVideosEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const payload = await getPublicGallery();
        setGalleryEnabled(payload.features.gallery !== false);
        setVideosEnabled(payload.features.videos === true);
        setGallery(payload.gallery);
        setGalleryYears(payload.galleryYears);
        setVideos(payload.videos);
        const defaultYear = payload.gallery.find((group) => group.items.length > 0)?.year
          ?? payload.galleryYears[0]
          ?? payload.gallery[0]?.year
          ?? null;
        setSelectedYear(defaultYear);
        setSelectedCategory(ALL_CATEGORY);
      } catch (e) {
        console.error('Failed to load gallery from API', e);
        setGallery([]);
        setGalleryYears([]);
        setVideos([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  useEffect(() => {
    setSelectedImage(null);
  }, [selectedCategory, selectedYear]);

  const activeYear = useMemo(
    () => gallery.find((group) => group.year === selectedYear) ?? null,
    [gallery, selectedYear],
  );

  const categories = useMemo(
    () => activeYear?.categories.map((category) => category.name).filter(Boolean) ?? [],
    [activeYear],
  );

  const filteredImages = useMemo(() => {
    if (!activeYear) return [] as GalleryImage[];
    if (selectedCategory === ALL_CATEGORY) {
      return [...activeYear.items].sort((a, b) => a.order - b.order);
    }
    const category = activeYear.categories.find((item) => item.name === selectedCategory);
    return [...(category?.images ?? [])].sort((a, b) => a.order - b.order);
  }, [activeYear, selectedCategory]);

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    setSelectedCategory(ALL_CATEGORY);
  };

  if (!loading && !galleryEnabled) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="pt-20">
      <section className="gallery-hero">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="gallery-hero-content"
        >
          <p className="gallery-hero-description">
            Explore life at FSA through images that capture our vibrant community.
          </p>
        </motion.div>
      </section>

      <section className="gallery-filter-section">
        <div className="gallery-filter-container">
          {galleryYears.length > 0 && (
            <div className="gallery-filter-buttons gallery-year-buttons" role="group" aria-label="Filter gallery by year">
              {galleryYears.map((year) => (
                <motion.button
                  key={year}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleYearChange(year)}
                  className={`gallery-filter-btn ${selectedYear === year ? 'active' : ''}`}
                >
                  {year}
                </motion.button>
              ))}
            </div>
          )}
          <div className="gallery-filter-buttons" role="group" aria-label="Filter gallery by category">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedCategory(ALL_CATEGORY)}
              className={`gallery-filter-btn ${selectedCategory === ALL_CATEGORY ? 'active' : ''}`}
            >
              All photos
            </motion.button>
            {categories.map((category) => (
              <motion.button
                key={category}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedCategory(category)}
                className={`gallery-filter-btn ${selectedCategory === category ? 'active' : ''}`}
              >
                {category}
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      <section className="gallery-grid-section">
        <div className="gallery-grid-container">
          {loading ? (
            <div className="gallery-loading">
              <Loader2 className="gallery-loading-icon" />
            </div>
          ) : filteredImages.length === 0 ? (
            <div className="gallery-empty">
              <ImageIcon className="gallery-empty-icon" />
              <p className="gallery-empty-text">No images yet.</p>
            </div>
          ) : (
            <motion.div layout className="gallery-grid">
              <AnimatePresence mode="popLayout">
                {filteredImages.map((image, index) => (
                  <motion.div
                    key={image.id || `${image.src}-${index}`}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.4 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.97 }}
                    className={`gallery-card ${index === 0 ? 'featured' : ''}`}
                    onClick={() => setSelectedImage(index)}
                  >
                    <div className="gallery-card-inner">
                      <div className="gallery-card-image-wrapper">
                        <motion.img
                          src={image.src}
                          alt={image.alt}
                          className="gallery-card-image"
                        />
                        <div className="gallery-card-overlay" />
                        <div className="gallery-card-info">
                          <h3 className="gallery-card-title">{image.alt}</h3>
                          <div className="gallery-card-category">
                            {image.category}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </section>

      {videosEnabled && videos.length > 0 && (
        <section className="gallery-videos-section">
          <div className="gallery-grid-container">
            <h2 className="gallery-videos-title">Videos</h2>
            <div className="gallery-videos-grid">
              {videos.map((video) => (
                <article key={video.id} className="gallery-video-card">
                  <div className="gallery-video-embed">
                    <iframe
                      src={video.embedUrl}
                      title={video.title || 'School video'}
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                  {video.title && <h3 className="gallery-video-title">{video.title}</h3>}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <AnimatePresence>
        {selectedImage !== null && filteredImages[selectedImage] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedImage(null)}
            onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchStartX === null) return;
              const diff = e.changedTouches[0].clientX - touchStartX;
              if (Math.abs(diff) > 50) {
                if (diff < 0) {
                  setSelectedImage((prev) =>
                    prev === null ? null : (prev + 1) % filteredImages.length
                  );
                } else {
                  setSelectedImage((prev) =>
                    prev === null ? null : (prev - 1 + filteredImages.length) % filteredImages.length
                  );
                }
              }
              setTouchStartX(null);
            }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              backgroundColor: 'rgba(0, 0, 0, 0.92)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setSelectedImage(null)}
              className="gallery-modal-close"
              style={{
                position: 'fixed',
                top: '1.5rem',
                right: '1.5rem',
                zIndex: 10001,
              }}
            >
              <X className="gallery-modal-close-icon" />
            </motion.button>

            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                maxWidth: '85vw',
                maxHeight: '85vh',
                cursor: 'default',
              }}
            >
              <img
                src={filteredImages[selectedImage].src}
                alt={filteredImages[selectedImage].alt}
                style={{
                  display: 'block',
                  maxWidth: '85vw',
                  maxHeight: '75vh',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: '0.5rem',
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                }}
              />
              <div className="gallery-modal-info">
                <h3 className="gallery-modal-title">
                  {filteredImages[selectedImage].alt}
                </h3>
                <div className="gallery-modal-category">
                  {filteredImages[selectedImage].category}
                </div>
                <div className="gallery-modal-counter">
                  {selectedImage + 1} / {filteredImages.length}
                </div>
              </div>
            </motion.div>

            <div className="gallery-modal-nav">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage((prev) =>
                    prev === null ? null : (prev - 1 + filteredImages.length) % filteredImages.length
                  );
                }}
                className="gallery-modal-nav-btn"
              >
                <svg className="gallery-modal-nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage((prev) =>
                    prev === null ? null : (prev + 1) % filteredImages.length
                  );
                }}
                className="gallery-modal-nav-btn"
              >
                <svg className="gallery-modal-nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
