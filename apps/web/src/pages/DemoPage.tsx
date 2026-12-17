import { Clock } from "../features/countdown/Clock";
import { useDemoConfig } from "../features/demo/demoStore";
import { DemoBanner } from "../components/DemoBanner";

export function DemoPage() {
    const config = useDemoConfig()
    return (
        <Clock title={config.title} target={config.target} phase={config.phase} message={config.message}>
      <DemoBanner />
    </Clock>
    )
}