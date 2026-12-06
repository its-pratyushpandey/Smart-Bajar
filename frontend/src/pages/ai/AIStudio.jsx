import { useMemo, useState } from 'react';
import {
  Sparkles,
  MessageSquare,
  Wand2,
  Compass,
  Image as ImageIcon,
  Scale,
  Tag,
  TrendingUp,
  Boxes,
  LineChart,
  Users,
  Smile,
  FileText,
  Undo2,
  Headphones,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../lib/constants.js';
import { PageHeader } from '../../components/common/index.jsx';
import { Tabs, Spinner } from '../../components/ui/index.jsx';
import * as C from './CustomerFeatures.jsx';
import * as A from './AnalyticsFeatures.jsx';

const CUSTOMER_TABS = [
  { key: 'assistant', label: 'Shopping Assistant', icon: MessageSquare, Component: C.AssistantFeature },
  { key: 'recommendations', label: 'Recommendations', icon: Wand2, Component: C.RecommendationsFeature },
  { key: 'navigator', label: 'Mall Navigator', icon: Compass, Component: C.NavigatorFeature },
  { key: 'visual', label: 'Visual Search', icon: ImageIcon, Component: C.VisualSearchFeature },
  { key: 'price', label: 'Price Comparison', icon: Scale, Component: C.PriceComparisonFeature },
  { key: 'discounts', label: 'Offers', icon: Tag, Component: C.DiscountsFeature },
  { key: 'support', label: 'Support', icon: Headphones, Component: C.SupportFeature },
  { key: 'personalized', label: 'For You', icon: Sparkles, Component: C.PersonalizedFeature },
];

const ANALYTICS_TABS = [
  { key: 'demand', label: 'Demand Forecast', icon: TrendingUp, Component: A.DemandFeature },
  { key: 'inventory', label: 'Inventory', icon: Boxes, Component: A.InventoryFeature },
  { key: 'sales', label: 'Sales Prediction', icon: LineChart, Component: A.SalesForecastFeature },
  { key: 'behavior', label: 'Behaviour', icon: Users, Component: A.BehaviorFeature },
  { key: 'sentiment', label: 'Sentiment', icon: Smile, Component: A.SentimentFeature },
  { key: 'summary', label: 'Review Summary', icon: FileText, Component: A.ReviewSummaryFeature },
  { key: 'returns', label: 'Returns', icon: Undo2, Component: A.ReturnsFeature },
  { key: 'price', label: 'Price Comparison', icon: Scale, Component: C.PriceComparisonFeature },
];

export default function AIStudio() {
  const { user } = useAuth();
  const isCustomer = user?.role === ROLES.CUSTOMER;
  const tabs = useMemo(() => (isCustomer ? CUSTOMER_TABS : ANALYTICS_TABS), [isCustomer]);
  const [active, setActive] = useState(tabs[0]?.key);

  const current = tabs.find((t) => t.key === active) || tabs[0];
  const Component = current?.Component;

  return (
    <div className="space-y-5">
      <PageHeader
        title={isCustomer ? 'Shopping Assistant' : 'Insights'}
        subtitle={
          isCustomer
            ? 'Smart product discovery, price comparison, and order support.'
            : 'Demand forecasts, inventory health, and sales analytics.'
        }
      />

      <Tabs tabs={tabs} active={active} onChange={setActive} />

      <div key={active} className="animate-fade-in">
        {Component ? <Component /> : <div className="flex justify-center py-16"><Spinner size={28} /></div>}
      </div>
    </div>
  );
}
