import { useSession, signIn, signOut } from "./lib/auth-client";
import { Dashboard } from "./components/Dashboard";

function App() {
    const { data: session, isPending } = useSession();

    if (isPending) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-background">
                <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent"></div>
            </div>
        );
    }

    // Authenticated: show dashboard
    if (session) {
        return <Dashboard user={session.user} onSignOut={() => signOut()} />;
    }

    // Not authenticated: show landing page
    const now = new Date();
    const minuteDeg = now.getMinutes() * 6;
    const hourDeg = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;
    const secondDeg = now.getSeconds() * 6;

    return (
        <div className="min-h-screen bg-background text-foreground px-5 sm:px-12 pb-12">
            <header className="max-w-6xl mx-auto py-5 border-b-4 border-foreground flex items-center justify-between gap-4 flex-wrap">
                <span className="font-display font-extrabold text-xl tracking-tight">
                    whats their time<span className="text-primary">.</span>
                </span>
                <span className="text-xs sm:text-[13px] font-semibold uppercase tracking-[0.08em]">
                    Track friends across time zones
                </span>
            </header>

            <main className="max-w-6xl mx-auto flex flex-wrap items-center gap-12 pt-10 sm:pt-12">
                <section className="flex-[1_1_520px] min-w-0 flex flex-col gap-7">
                    <h1 className="font-display font-extrabold text-6xl sm:text-8xl leading-[0.92] tracking-[-0.045em]">
                        Their time.<br />At a glance<span className="text-primary">.</span>
                    </h1>
                    <p className="text-lg sm:text-xl leading-relaxed text-[#3D3D3D] max-w-[500px]">
                        Track time for your friends across the world, with weather, air quality and whether they're at work.
                    </p>
                    <div className="flex items-center gap-5 flex-wrap">
                        <button
                            onClick={() => signIn.social({
                                provider: "google",
                                callbackURL: window.location.origin
                            })}
                            className="h-14 px-7 bg-primary text-primary-foreground font-semibold text-base flex items-center gap-3 hover:bg-[#A3000B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                        >
                            <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
                                <path
                                    fill="currentColor"
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                />
                                <path
                                    fill="currentColor"
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                />
                                <path
                                    fill="currentColor"
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                />
                                <path
                                    fill="currentColor"
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                />
                            </svg>
                            Continue with Google
                        </button>
                        <span className="text-sm text-muted-foreground">Free forever. No credit card needed.</span>
                    </div>
                </section>

                {/* Railway clock, set to the visitor's time on load */}
                <section className="flex-[0_1_380px] flex justify-center w-full sm:w-auto" aria-hidden="true">
                    <div className="relative w-[260px] h-[260px] sm:w-[340px] sm:h-[340px] [--tick-r:-114px] sm:[--tick-r:-152px] rounded-full border-[10px] border-foreground bg-background">
                        {Array.from({ length: 12 }, (_, i) => (
                            <div
                                key={i}
                                className="absolute left-1/2 top-1/2 w-2 h-[26px] sm:h-[34px] -ml-1 bg-foreground origin-top"
                                style={{ transform: `rotate(${i * 30}deg) translateY(var(--tick-r))` }}
                            />
                        ))}
                        <div className="absolute left-1/2 top-1/2 w-3.5 h-[28%] -ml-[7px] bg-foreground origin-bottom" style={{ transform: `translateY(-100%) rotate(${hourDeg}deg)` }} />
                        <div className="absolute left-1/2 top-1/2 w-2.5 h-[42%] -ml-[5px] bg-foreground origin-bottom" style={{ transform: `translateY(-100%) rotate(${minuteDeg}deg)` }} />
                        <div className="absolute left-1/2 top-1/2 w-[3px] h-[45%] -ml-[1.5px] bg-primary origin-bottom" style={{ transform: `translateY(-100%) rotate(${secondDeg}deg)` }}>
                            <div className="absolute left-1/2 top-[8%] w-6 h-6 sm:w-[30px] sm:h-[30px] -translate-x-1/2 rounded-full bg-primary" />
                        </div>
                        <div className="absolute left-1/2 top-1/2 w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-primary" />
                    </div>
                </section>
            </main>

            <section className="max-w-6xl mx-auto mt-12 grid grid-cols-3 border-t-4 border-foreground">
                <div className="pt-5 pr-3 sm:pr-5">
                    <div className="font-display font-extrabold text-2xl sm:text-[40px] tracking-tight">280+</div>
                    <div className="text-xs sm:text-sm text-[#3D3D3D]">cities worldwide</div>
                </div>
                <div className="pt-5 px-3 sm:px-5 border-l border-foreground">
                    <div className="font-display font-extrabold text-2xl sm:text-[40px] tracking-tight">Live</div>
                    <div className="text-xs sm:text-sm text-[#3D3D3D]">times, weather and air quality</div>
                </div>
                <div className="pt-5 pl-3 sm:pl-5 border-l border-foreground">
                    <div className="font-display font-extrabold text-2xl sm:text-[40px] tracking-tight">9–6</div>
                    <div className="text-xs sm:text-sm text-[#3D3D3D]">see who's at work</div>
                </div>
            </section>
        </div>
    );
}

export default App;
