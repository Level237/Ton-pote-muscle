@php
    $showHistory = request()->query('vue') === 'historique';
@endphp

<x-layouts.admin :title="$member->name">
    <div class="mx-auto max-w-xl space-y-8">
        @if ($showHistory)
            <header class="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <a
                        href="{{ route('admin.enrollments.show', $member) }}"
                        class="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-medium text-text hover:border-primary hover:text-primary"
                    >
                        ← Retour au suivi
                    </a>
                    <h1 class="mt-4 font-display text-2xl font-bold uppercase tracking-wide">{{ $member->name }}</h1>
                    <p class="mt-1 text-sm text-muted">
                        @if ($member->username)
                            {{ '@'.$member->username }} ·
                        @endif
                        {{ $member->email }}
                        @if ($member->phone)
                            · {{ $member->phone }}
                        @endif
                    </p>
                </div>

                <a
                    href="{{ route('admin.messages.show', $member) }}"
                    class="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-text hover:border-primary hover:text-primary"
                >
                    Écrire un message
                </a>
            </header>

            @include('admin.members._history', [
                'historyEntries' => $historyEntries,
                'historyFilters' => $historyFilters,
                'showMemberColumn' => false,
                'typeParam' => 'history_type',
                'periodParam' => 'history_period',
                'formAction' => route('admin.enrollments.show', $member),
                'resetUrl' => route('admin.enrollments.show', ['user' => $member, 'vue' => 'historique']),
                'hiddenFields' => [
                    'vue' => 'historique',
                ],
            ])
        @else
            <div class="flex flex-wrap items-center justify-end gap-2">
                <a
                    href="{{ route('admin.enrollments.show', ['user' => $member, 'vue' => 'historique']) }}"
                    class="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-text hover:border-primary hover:text-primary"
                >
                    Historique
                </a>
                <a
                    href="{{ route('admin.messages.show', $member) }}"
                    class="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-text hover:border-primary hover:text-primary"
                >
                    Écrire un message
                </a>
            </div>

            @include('training.board', [
                'coach' => true,
                'tabRoute' => 'admin.enrollments.show',
                'tabParams' => ['user' => $member],
            ])

            @include('admin.members._bilans', ['member' => $member])
        @endif
    </div>
</x-layouts.admin>
