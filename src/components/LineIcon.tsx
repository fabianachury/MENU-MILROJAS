import {
  Beef,
  Beer,
  Cake,
  CakeSlice,
  Candy,
  ChefHat,
  Cherry,
  Citrus,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  Donut,
  Drumstick,
  EggFried,
  Fish,
  Flame,
  Gift,
  IceCreamCone,
  Layers,
  Leaf,
  Martini,
  Milk,
  Pizza,
  Popsicle,
  Salad,
  Sandwich,
  Soup,
  Sparkles,
  Sun,
  UtensilsCrossed,
  Wheat,
  Wine,
} from 'lucide-react';
import type { LineIconKey } from '../types/menu';

interface LineIconProps {
  icon: LineIconKey;
  className?: string;
}

export function LineIcon({ icon, className = 'w-4 h-4' }: LineIconProps) {
  switch (icon) {
    case 'layers':
      return <Layers className={className} />;
    case 'croissant':
      return <Croissant className={className} />;
    case 'cake-slice':
      return <CakeSlice className={className} />;
    case 'cake':
      return <Cake className={className} />;
    case 'cookie':
      return <Cookie className={className} />;
    case 'donut':
      return <Donut className={className} />;
    case 'ice-cream':
      return <IceCreamCone className={className} />;
    case 'popsicle':
      return <Popsicle className={className} />;
    case 'candy':
      return <Candy className={className} />;
    case 'cherry':
      return <Cherry className={className} />;
    case 'pizza':
      return <Pizza className={className} />;
    case 'sandwich':
      return <Sandwich className={className} />;
    case 'beef':
      return <Beef className={className} />;
    case 'drumstick':
      return <Drumstick className={className} />;
    case 'fish':
      return <Fish className={className} />;
    case 'soup':
      return <Soup className={className} />;
    case 'salad':
      return <Salad className={className} />;
    case 'egg-fried':
      return <EggFried className={className} />;
    case 'wheat':
      return <Wheat className={className} />;
    case 'utensils':
      return <UtensilsCrossed className={className} />;
    case 'chef-hat':
      return <ChefHat className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'glass':
      return <CupSoda className={className} />;
    case 'wine':
      return <Wine className={className} />;
    case 'martini':
      return <Martini className={className} />;
    case 'beer':
      return <Beer className={className} />;
    case 'milk':
      return <Milk className={className} />;
    case 'citrus':
      return <Citrus className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'leaf':
      return <Leaf className={className} />;
    case 'gift':
      return <Gift className={className} />;
    case 'sparkles':
    default:
      return <Sparkles className={className} />;
  }
}
