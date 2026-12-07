<?php

namespace App\Support;

use App\Models\BilanSubmission;
use App\Models\HydrationLog;
use App\Models\MealLog;
use App\Models\User;
use App\Models\WeightLog;
use App\Models\WorkoutLog;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

final class MemberHistory
{
    /** @var array<string, string> */
    public const TYPES = [
        'all' => 'Tout',
        'workout' => 'Séances',
        'weight' => 'Pesées',
        'hydration' => 'Hydratation',
        'meal' => 'Repas',
        'bilan' => 'Bilans',
    ];

    /** @var array<string, string> */
    public const PERIODS = [
        '7d' => '7 derniers jours',
        '30d' => '30 derniers jours',
        '90d' => '3 derniers mois',
        'all' => 'Tout l’historique',
    ];

    /**
     * @param  array{
     *     member_id?: int|null,
     *     type?: string,
     *     period?: string,
     *     q?: string,
     *     limit?: int
     * }  $filters
     * @return Collection<int, array{
     *     type: string,
     *     type_label: string,
     *     date: Carbon,
     *     member: User|null,
     *     title: string,
     *     detail: string,
     *     status: string|null,
     *     danger: bool
     * }>
     */
    public static function entries(array $filters = []): Collection
    {
        $memberId = isset($filters['member_id']) && $filters['member_id'] ? (int) $filters['member_id'] : null;
        $type = array_key_exists($filters['type'] ?? 'all', self::TYPES) ? (string) ($filters['type'] ?? 'all') : 'all';
        $period = array_key_exists($filters['period'] ?? '30d', self::PERIODS) ? (string) ($filters['period'] ?? '30d') : '30d';
        $search = trim((string) ($filters['q'] ?? ''));
        $limit = max(1, (int) ($filters['limit'] ?? 100));

        $since = match ($period) {
            '7d' => now()->subDays(7)->startOfDay(),
            '30d' => now()->subDays(30)->startOfDay(),
            '90d' => now()->subDays(90)->startOfDay(),
            default => null,
        };

        $entries = collect();

        if ($type === 'all' || $type === 'workout') {
            $workouts = WorkoutLog::query()
                ->with(['member:id,name,username,email', 'workout:id,title,total_duration_seconds'])
                ->when($memberId !== null, fn ($q) => $q->where('user_id', $memberId))
                ->when($since !== null, fn ($q) => $q->whereDate('performed_on', '>=', $since->toDateString()))
                ->when($search !== '', function ($q) use ($search): void {
                    $q->where(function ($sub) use ($search): void {
                        $sub->whereHas('member', fn ($m) => $m
                            ->where('name', 'like', '%'.$search.'%')
                            ->orWhere('username', 'like', '%'.$search.'%')
                            ->orWhere('email', 'like', '%'.$search.'%'))
                            ->orWhereHas('workout', fn ($w) => $w->where('title', 'like', '%'.$search.'%'));
                    });
                })
                ->orderByDesc('performed_on')
                ->orderByDesc('id')
                ->limit($limit)
                ->get();

            foreach ($workouts as $log) {
                $parts = [$log->modeLabel()];
                $duration = $log->durationMinutes();
                if ($duration > 0) {
                    $parts[] = $duration.' min';
                }
                if ($log->feedbackLabel()) {
                    $parts[] = $log->feedbackLabel();
                }
                if ($log->points_awarded > 0) {
                    $parts[] = '+'.$log->points_awarded.' pts';
                }

                $entries->push([
                    'type' => 'workout',
                    'type_label' => 'Séance',
                    'date' => $log->completed_at ?? $log->performed_on->copy()->endOfDay(),
                    'member' => $log->member,
                    'title' => $log->workout?->title ?? 'Séance',
                    'detail' => implode(' · ', $parts),
                    'status' => $log->abandoned ? 'Abandonnée' : ($log->isCompleted() ? 'Terminée' : 'En cours'),
                    'danger' => (bool) $log->abandoned,
                ]);
            }
        }

        if ($type === 'all' || $type === 'weight') {
            $weights = WeightLog::query()
                ->with('member:id,name,username,email')
                ->when($memberId !== null, fn ($q) => $q->where('user_id', $memberId))
                ->when($since !== null, fn ($q) => $q->whereDate('weighed_on', '>=', $since->toDateString()))
                ->when($search !== '', function ($q) use ($search): void {
                    $q->whereHas('member', fn ($m) => $m
                        ->where('name', 'like', '%'.$search.'%')
                        ->orWhere('username', 'like', '%'.$search.'%')
                        ->orWhere('email', 'like', '%'.$search.'%'));
                })
                ->orderByDesc('weighed_on')
                ->orderByDesc('id')
                ->limit($limit)
                ->get();

            foreach ($weights as $log) {
                $entries->push([
                    'type' => 'weight',
                    'type_label' => 'Pesée',
                    'date' => $log->weighed_on->copy()->endOfDay(),
                    'member' => $log->member,
                    'title' => $log->formatted(),
                    'detail' => 'Semaine du '.$log->week_start->format('d/m/Y'),
                    'status' => null,
                    'danger' => false,
                ]);
            }
        }

        if ($type === 'all' || $type === 'hydration') {
            $hydrations = HydrationLog::query()
                ->with('member:id,name,username,email')
                ->where('glasses', '>', 0)
                ->when($memberId !== null, fn ($q) => $q->where('user_id', $memberId))
                ->when($since !== null, fn ($q) => $q->whereDate('day', '>=', $since->toDateString()))
                ->when($search !== '', function ($q) use ($search): void {
                    $q->whereHas('member', fn ($m) => $m
                        ->where('name', 'like', '%'.$search.'%')
                        ->orWhere('username', 'like', '%'.$search.'%')
                        ->orWhere('email', 'like', '%'.$search.'%'));
                })
                ->orderByDesc('day')
                ->orderByDesc('id')
                ->limit($limit)
                ->get();

            foreach ($hydrations as $log) {
                $entries->push([
                    'type' => 'hydration',
                    'type_label' => 'Hydratation',
                    'date' => $log->day->copy()->endOfDay(),
                    'member' => $log->member,
                    'title' => $log->glasses.' verre'.($log->glasses > 1 ? 's' : ''),
                    'detail' => 'Suivi journalier',
                    'status' => null,
                    'danger' => false,
                ]);
            }
        }

        if ($type === 'all' || $type === 'meal') {
            $meals = MealLog::query()
                ->with('member:id,name,username,email')
                ->when($memberId !== null, fn ($q) => $q->where('user_id', $memberId))
                ->when($since !== null, fn ($q) => $q->whereDate('day', '>=', $since->toDateString()))
                ->when($search !== '', function ($q) use ($search): void {
                    $q->where(function ($sub) use ($search): void {
                        $sub->where('note', 'like', '%'.$search.'%')
                            ->orWhereHas('member', fn ($m) => $m
                                ->where('name', 'like', '%'.$search.'%')
                                ->orWhere('username', 'like', '%'.$search.'%')
                                ->orWhere('email', 'like', '%'.$search.'%'));
                    });
                })
                ->orderByDesc('day')
                ->orderByDesc('id')
                ->limit($limit)
                ->get();

            foreach ($meals as $log) {
                $taken = array_values(array_filter([
                    $log->breakfast ? 'Matin' : null,
                    $log->lunch ? 'Midi' : null,
                    $log->dinner ? 'Soir' : null,
                ]));
                $detail = count($taken) > 0 ? implode(' · ', $taken) : 'Note repas';
                if ($log->note) {
                    $detail .= ' — '.mb_strimwidth($log->note, 0, 70, '…');
                }

                $entries->push([
                    'type' => 'meal',
                    'type_label' => 'Repas',
                    'date' => $log->day->copy()->endOfDay(),
                    'member' => $log->member,
                    'title' => count($taken).'/3 repas validés',
                    'detail' => $detail,
                    'status' => null,
                    'danger' => false,
                ]);
            }
        }

        if ($type === 'all' || $type === 'bilan') {
            $bilans = BilanSubmission::query()
                ->with(['member:id,name,username,email', 'bilan:id,title'])
                ->when($memberId !== null, fn ($q) => $q->where('user_id', $memberId))
                ->when($since !== null, fn ($q) => $q->where('submitted_at', '>=', $since))
                ->when($search !== '', function ($q) use ($search): void {
                    $q->where(function ($sub) use ($search): void {
                        $sub->whereHas('member', fn ($m) => $m
                            ->where('name', 'like', '%'.$search.'%')
                            ->orWhere('username', 'like', '%'.$search.'%')
                            ->orWhere('email', 'like', '%'.$search.'%'))
                            ->orWhereHas('bilan', fn ($b) => $b->where('title', 'like', '%'.$search.'%'));
                    });
                })
                ->orderByDesc('submitted_at')
                ->orderByDesc('id')
                ->limit($limit)
                ->get();

            foreach ($bilans as $submission) {
                $entries->push([
                    'type' => 'bilan',
                    'type_label' => 'Bilan',
                    'date' => $submission->submitted_at ?? $submission->created_at,
                    'member' => $submission->member,
                    'title' => $submission->bilan?->title ?? 'Bilan',
                    'detail' => 'Formulaire rempli',
                    'status' => 'Soumis',
                    'danger' => false,
                ]);
            }
        }

        return $entries
            ->sortByDesc(fn (array $entry) => $entry['date']->getTimestamp())
            ->take($limit)
            ->values();
    }
}
