@php
    use App\Support\MemberHistory;

    $showMemberColumn = $showMemberColumn ?? false;
    $typeParam = $typeParam ?? 'type';
    $periodParam = $periodParam ?? 'period';
    $formAction = $formAction ?? url()->current();
    $hiddenFields = $hiddenFields ?? [];
    $allMembers = $allMembers ?? collect();
    $selectedMemberId = $historyFilters['member_id'] ?? null;
    $selectedType = $historyFilters['type'] ?? 'all';
    $selectedPeriod = $historyFilters['period'] ?? '30d';
    $hasActiveFilter = ($showMemberColumn && $selectedMemberId) || $selectedType !== 'all' || $selectedPeriod !== '30d';
@endphp

<section id="historique" class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
            <h2 class="text-sm font-semibold text-text">Historique passé</h2>
            <p class="text-xs text-muted">
                {{ $historyEntries->count() }} événement{{ $historyEntries->count() > 1 ? 's' : '' }}
            </p>
        </div>

        @if ($hasActiveFilter)
            <a
                href="{{ $resetUrl ?? $formAction }}"
                class="text-xs font-medium text-muted hover:text-primary"
            >
                Réinitialiser les filtres
            </a>
        @endif
    </div>

    <form method="GET" action="{{ $formAction }}#historique" class="flex flex-wrap items-center gap-2">
        @foreach ($hiddenFields as $name => $value)
            @if ($value !== null && $value !== '')
                <input type="hidden" name="{{ $name }}" value="{{ $value }}">
            @endif
        @endforeach

        @if ($showMemberColumn)
            <label class="sr-only" for="history-member">Membre</label>
            <select
                id="history-member"
                name="member_id"
                class="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none focus:border-primary"
            >
                <option value="">Tous les membres</option>
                @foreach ($allMembers as $m)
                    <option value="{{ $m->id }}" @selected((int) $selectedMemberId === (int) $m->id)>
                        {{ $m->name }}@if ($m->username) ({{ '@'.$m->username }})@endif
                    </option>
                @endforeach
            </select>
        @endif

        <label class="sr-only" for="history-type-{{ $typeParam }}">Type d’activité</label>
        <select
            id="history-type-{{ $typeParam }}"
            name="{{ $typeParam }}"
            class="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none focus:border-primary"
        >
            @foreach (MemberHistory::TYPES as $key => $label)
                <option value="{{ $key }}" @selected($selectedType === $key)>{{ $label }}</option>
            @endforeach
        </select>

        <label class="sr-only" for="history-period-{{ $periodParam }}">Période</label>
        <select
            id="history-period-{{ $periodParam }}"
            name="{{ $periodParam }}"
            class="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none focus:border-primary"
        >
            @foreach (MemberHistory::PERIODS as $key => $label)
                <option value="{{ $key }}" @selected($selectedPeriod === $key)>{{ $label }}</option>
            @endforeach
        </select>

        <button
            type="submit"
            class="min-h-10 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-text hover:border-primary hover:text-primary"
        >
            Filtrer
        </button>
    </form>

    <div class="overflow-hidden rounded-xl border border-border bg-surface">
        @if ($historyEntries->isEmpty())
            <p class="px-5 py-10 text-sm text-muted">
                Aucun historique pour ces critères.
            </p>
        @else
            <ul class="divide-y divide-border">
                @foreach ($historyEntries as $entry)
                    <li class="flex items-start justify-between gap-4 px-4 py-3.5">
                        <div class="min-w-0 flex-1">
                            <div class="flex flex-wrap items-center gap-2">
                                <span class="rounded border border-border px-1.5 py-0.5 text-[11px] font-medium text-muted">
                                    {{ $entry['type_label'] }}
                                </span>
                                @if ($showMemberColumn && $entry['member'])
                                    <a
                                        href="{{ route('admin.enrollments.show', $entry['member']) }}"
                                        class="truncate text-sm font-medium text-text hover:text-primary"
                                    >
                                        {{ $entry['member']->name }}
                                    </a>
                                @endif
                                @if ($entry['status'])
                                    <span class="text-[11px] font-semibold uppercase tracking-wider {{ $entry['danger'] ? 'text-danger' : 'text-primary' }}">
                                        {{ $entry['status'] }}
                                    </span>
                                @endif
                            </div>

                            <p class="mt-1 truncate text-sm font-medium text-text">
                                {{ $entry['title'] }}
                            </p>
                            @if ($entry['detail'])
                                <p class="mt-0.5 truncate text-xs text-muted">
                                    {{ $entry['detail'] }}
                                </p>
                            @endif
                        </div>

                        <p class="shrink-0 text-xs tabular-nums text-muted">
                            {{ $entry['date']->format('d/m/Y') }}
                        </p>
                    </li>
                @endforeach
            </ul>
        @endif
    </div>
</section>
