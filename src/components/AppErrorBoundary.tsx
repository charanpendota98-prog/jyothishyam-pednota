import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * యాప్ ఎర్రర్ బౌండరీ — ఏ పుటలోనైనా ఊహించని క్రాష్ వస్తే, తెల్ల/నల్ల
 * ఖాళీ తెర కాకుండా తెలుగులో అర్థమయ్యే సందేశం + "మళ్లీ ప్రయత్నించండి" బటన్.
 * (జాతకం లెక్కలో తప్పు జరిగినా వినియోగదారుడి వివరాలు పోకుండా ఉంటాయి —
 * వివరాలు localStorage లో ఉంటాయి, పేజీ రీలోడ్‌లో తిరిగి వస్తాయి.)
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // కన్సోల్‌లో మాత్రమే — బయటికి ఏమీ పంపబడదు (గోప్యత).
    console.error('[jyotishyam] page crash:', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#05060E] text-[#EDE8E0]">
        <div className="max-w-lg w-full border border-[#C9A96E]/40 rounded-xl p-6 bg-[#0B0D18]">
          <h1 className="text-xl font-bold text-[#C9A96E] mb-2">క్షమించండి — ఈ పుటలో లోపం వచ్చింది</h1>
          <p className="text-sm leading-relaxed text-[#EDE8E0]/85 mb-4">
            మీ జన్మ వివరాలు భద్రంగా ఉన్నాయి. కింది బటన్ నొక్కి మళ్లీ ప్రయత్నించండి —
            అది పనిచేయకపోతే పేజీని రీఫ్రెష్ చేయండి.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="px-4 py-2 rounded-lg bg-[#C9A96E] text-[#05060E] font-bold text-sm"
            >
              మళ్లీ ప్రయత్నించండి
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg border border-[#C9A96E]/50 text-[#EDE8E0] text-sm"
            >
              పేజీ రీఫ్రెష్
            </button>
          </div>
          <details className="mt-4 text-xs text-[#EDE8E0]/60">
            <summary className="cursor-pointer">సాంకేతిక వివరాలు (పండితుడికి/డెవలపర్‌కి)</summary>
            <pre className="mt-2 whitespace-pre-wrap break-words">{error.message}</pre>
          </details>
        </div>
      </div>
    );
  }
}

export default AppErrorBoundary;
