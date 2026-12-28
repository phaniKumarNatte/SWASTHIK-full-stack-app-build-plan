'use strict';

// [slug, name, Telugu, Hindi, icon, parent slug]
const CATEGORIES = [
  ['restaurants', 'Restaurants', 'రెస్టారెంట్లు', 'रेस्टोरेंट', 'utensils', null],
  ['shopping', 'Shopping', 'షాపింగ్', 'शॉपिंग', 'shopping-bag', null],
  ['healthcare', 'Healthcare', 'ఆరోగ్య సంరక్షణ', 'स्वास्थ्य सेवा', 'heart-pulse', null],
  ['electronics', 'Electronics', 'ఎలక్ట్రానిక్స్', 'इलेक्ट्रॉनिक्स', 'monitor', null],
  ['jewellery', 'Jewellery', 'ఆభరణాలు', 'आभूषण', 'gem', null],
  ['services', 'Services', 'సేవలు', 'सेवाएं', 'briefcase', null],
  ['supermarkets', 'Supermarkets', 'సూపర్ మార్కెట్లు', 'सुपरमार्केट', 'shopping-cart', 'shopping'],
  ['fashion', 'Fashion', 'ఫ్యాషన్', 'फैशन', 'shirt', 'shopping'],
  ['home-living', 'Home & Living', 'ఇల్లు & జీవనం', 'घर और रहन-सहन', 'house', 'shopping'],
  ['kids', 'Kids', 'పిల్లలు', 'बच्चे', 'baby', 'shopping'],
  ['medicine', 'Medicine', 'మందులు', 'दवाइयां', 'pill', 'healthcare'],
  ['beauty', 'Beauty', 'బ్యూటీ', 'ब्यूटी', 'sparkles', 'services'],
  ['fitness', 'Fitness', 'ఫిట్‌నెస్', 'फिटनेस', 'dumbbell', 'services'],
  ['events', 'Events', 'ఈవెంట్లు', 'इवेंट', 'calendar', 'services'],
  ['repair-services', 'Repair Services', 'రిపేర్ సేవలు', 'मरम्मत सेवाएं', 'wrench', 'services'],
];

// [slug, name, state, latitude, longitude]
const AREAS = [
  ['rajahmundry', 'Rajahmundry', 'Andhra Pradesh', 17.0005, 81.804],
  ['kakinada', 'Kakinada', 'Andhra Pradesh', 16.9891, 82.2475],
];

// Adds missing rows only, so later admin edits are never overwritten.
module.exports = {
  async up({ sequelize }) {
    await sequelize.transaction(async (transaction) => {
      for (const [index, [slug, name, nameTe, nameHi, icon, parent]] of CATEGORIES.entries()) {
        await sequelize.query(
          `INSERT INTO categories (slug, name, name_te, name_hi, icon, sort_order, parent_id)
           SELECT :slug, :name, :nameTe, :nameHi, :icon, :sortOrder,
                  (SELECT p.id FROM categories p WHERE p.slug = :parent)
           WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.slug = :slug)`,
          {
            replacements: { slug, name, nameTe, nameHi, icon, parent, sortOrder: (index + 1) * 10 },
            transaction,
          },
        );
      }
      for (const [index, [slug, name, state, latitude, longitude]] of AREAS.entries()) {
        await sequelize.query(
          `INSERT INTO areas (slug, name, state, latitude, longitude, sort_order)
           SELECT :slug, :name, :state, :latitude, :longitude, :sortOrder
           WHERE NOT EXISTS (SELECT 1 FROM areas a WHERE a.slug = :slug)`,
          {
            replacements: { slug, name, state, latitude, longitude, sortOrder: (index + 1) * 10 },
            transaction,
          },
        );
      }
    });
  },
  async down() {
    throw new Error('Reference data is not removed: users and businesses depend on it');
  },
};
