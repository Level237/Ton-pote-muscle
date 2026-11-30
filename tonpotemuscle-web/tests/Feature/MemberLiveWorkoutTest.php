<?php

namespace Tests\Feature;

use App\Enums\ProgramStatus;
use App\Models\Exercise;
use App\Models\MemberPlanItem;
use App\Models\Program;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutLog;
use App\Support\MemberPlanAssigner;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MemberLiveWorkoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_member_can_preview_and_start_todays_workout(): void
    {
        [$member, $item, $animated, $plain] = $this->givenWorkout();

        $this->actingAs($member)
            ->get(route('member.workouts.show', $item))
            ->assertOk()
            ->assertSee('HIIT test')
            ->assertSee('Commencez')
            ->assertSee($animated->title)
            ->assertSee('/storage/exercises/animated/pompes.webp')
            ->assertSee($plain->title)
            ->assertDontSee('/storage/exercises/planche.webp')
            ->assertSee('Voir la démo')
            ->assertSee('https://www.youtube.com/watch?v=planche-demo');

        $this->actingAs($member)
            ->post(route('member.workouts.start', $item))
            ->assertRedirect(route('member.workouts.live', $item));

        $this->assertDatabaseHas('workout_logs', [
            'user_id' => $member->id,
            'workout_id' => $item->workout_id,
            'mode' => 'live',
            'abandoned' => false,
        ]);

        $this->actingAs($member)
            ->get(route('member.workouts.live', $item))
            ->assertOk()
            ->assertSee('Suivant')
            ->assertSee('Voir la démo')
            ->assertSee('Comment faire')
            ->assertSee('Corps gain\\u00e9, poitrine vers le sol.', false)
            ->assertSee('Descends jusqu\\u2019aux coudes.', false);
    }

    public function test_live_workout_shows_prescribed_load(): void
    {
        [$member, $item] = $this->givenWorkout(loads: true);

        $this->actingAs($member)
            ->post(route('member.workouts.start', $item));

        $this->actingAs($member)
            ->get(route('member.workouts.live', $item))
            ->assertOk()
            ->assertSee('12 kg', false)
            ->assertSee('data-live="load"', false);
    }

    public function test_member_can_complete_a_live_workout(): void
    {
        [$member, $item] = $this->givenWorkout();
        $exercise = $item->workout->items->first();

        $this->actingAs($member)
            ->post(route('member.workouts.start', $item));

        $this->actingAs($member)
            ->postJson(route('member.workouts.complete', $item), [
                'abandoned' => false,
                'actual_duration_seconds' => 420,
                'exercises' => [
                    [
                        'workout_exercise_id' => $exercise->id,
                        'exercise_id' => $exercise->exercise_id,
                        'position' => 1,
                        'started_at' => now()->subMinutes(7)->toIso8601String(),
                        'ended_at' => now()->toIso8601String(),
                        'skipped' => false,
                    ],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('redirect', route('member.workouts.recap', $item));

        $this->assertDatabaseHas('workout_logs', [
            'user_id' => $member->id,
            'workout_id' => $item->workout_id,
            'points_awarded' => 12,
            'abandoned' => false,
        ]);

        $this->actingAs($member)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertSee('Faite aujourd’hui')
            ->assertDontSee('À faire aujourd’hui')
            ->assertDontSee('Débuter ma séance');

        $this->actingAs($member)
            ->get(route('dashboard', ['vue' => 'semaine']))
            ->assertOk()
            ->assertSee('Faite');
    }

    public function test_quitting_deletes_the_log_and_lets_member_start_again(): void
    {
        [$member, $item] = $this->givenWorkout();

        $this->actingAs($member)
            ->post(route('member.workouts.start', $item))
            ->assertRedirect(route('member.workouts.live', $item));

        $this->actingAs($member)
            ->postJson(route('member.workouts.complete', $item), [
                'abandoned' => true,
                'actual_duration_seconds' => 12,
                'exercises' => [],
            ])
            ->assertOk();

        $this->assertDatabaseMissing('workout_logs', [
            'user_id' => $member->id,
            'workout_id' => $item->workout_id,
        ]);

        $this->actingAs($member)
            ->post(route('member.workouts.start', $item))
            ->assertRedirect(route('member.workouts.live', $item));

        $this->assertEquals(1, WorkoutLog::query()
            ->where('user_id', $member->id)
            ->where('workout_id', $item->workout_id)
            ->count());
    }

    public function test_member_cannot_open_another_members_workout(): void
    {
        [, $item] = $this->givenWorkout();
        $other = User::factory()->member()->create();

        $this->actingAs($other)
            ->get(route('member.workouts.show', $item))
            ->assertNotFound();
    }

    public function test_member_can_catch_up_a_missed_workout_and_earn_reduced_points(): void
    {
        [$member, $missed] = $this->givenWorkout(plannedOn: now()->subDays(4)->toDateString());
        $exercise = $missed->workout->items->first();

        $this->actingAs($member)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertSee('À rattraper')
            ->assertSee('Rattraper cette séance');

        $this->actingAs($member)
            ->get(route('member.workouts.show', $missed))
            ->assertOk()
            ->assertSee('Rattrapage')
            ->assertSee('Rattraper cette séance');

        $this->actingAs($member)
            ->post(route('member.workouts.start', $missed))
            ->assertRedirect(route('member.workouts.live', $missed));

        $this->actingAs($member)
            ->postJson(route('member.workouts.complete', $missed), [
                'abandoned' => false,
                'actual_duration_seconds' => 300,
                'exercises' => [
                    [
                        'workout_exercise_id' => $exercise->id,
                        'exercise_id' => $exercise->exercise_id,
                        'position' => 1,
                        'started_at' => now()->subMinutes(5)->toIso8601String(),
                        'ended_at' => now()->toIso8601String(),
                        'skipped' => false,
                    ],
                ],
            ])
            ->assertOk();

        $this->assertDatabaseHas('workout_logs', [
            'user_id' => $member->id,
            'workout_id' => $missed->workout_id,
            'points_awarded' => 6,
            'abandoned' => false,
        ]);

        $this->actingAs($member)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertDontSee('À rattraper');
    }

    public function test_member_is_limited_to_one_catch_up_per_day_while_todays_workout_stays_open(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->member()->create();
        $workoutA = Workout::factory()->create(['title' => 'Séance A']);
        $workoutB = Workout::factory()->create(['title' => 'Séance B']);
        $workoutToday = Workout::factory()->create(['title' => 'Séance du jour']);

        $assigner = app(MemberPlanAssigner::class);
        $missedA = $assigner->assignWorkout($member, $admin, $workoutA, [now()->subDays(3)->toDateString()])->items()->first();
        $missedB = $assigner->assignWorkout($member, $admin, $workoutB, [now()->subDays(2)->toDateString()])->items()->first();
        $today = $assigner->assignWorkout($member, $admin, $workoutToday, [now()->toDateString()])->items()->first();

        // Premier rattrapage complété aujourd’hui
        $this->actingAs($member)->post(route('member.workouts.start', $missedA))->assertRedirect(route('member.workouts.live', $missedA));
        $this->actingAs($member)->postJson(route('member.workouts.complete', $missedA), [
            'abandoned' => false,
            'actual_duration_seconds' => 240,
            'exercises' => [],
        ])->assertOk();

        // Deuxième rattrapage le même jour : bloqué
        $this->actingAs($member)
            ->post(route('member.workouts.start', $missedB))
            ->assertRedirect(route('member.workouts.show', $missedB))
            ->assertSessionHas('error');

        // La séance du jour reste accessible
        $this->actingAs($member)
            ->post(route('member.workouts.start', $today))
            ->assertRedirect(route('member.workouts.live', $today));
    }

    public function test_member_cannot_catch_up_a_workout_from_a_closed_program(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->member()->create();
        $workout = Workout::factory()->create(['title' => 'Séance close']);
        $program = Program::factory()->create([
            'status' => ProgramStatus::Closed,
            'starts_on' => now()->subDays(20),
            'ends_on' => now()->subDays(2),
            'closed_at' => now()->subDay(),
        ]);

        $assignment = app(MemberPlanAssigner::class)->assignWorkout(
            $member,
            $admin,
            $workout,
            [now()->subDays(4)->toDateString()],
        );
        $assignment->update(['program_id' => $program->id]);
        $item = $assignment->items()->first();

        $this->actingAs($member)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertDontSee('À rattraper');

        $this->actingAs($member)
            ->post(route('member.workouts.start', $item))
            ->assertRedirect(route('member.workouts.show', $item))
            ->assertSessionHas('error');
    }

    /**
     * @return array{0: User, 1: MemberPlanItem, 2?: Exercise, 3?: Exercise}
     */
    private function givenWorkout(bool $loads = false, ?string $plannedOn = null): array
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->member()->create();
        $animated = Exercise::factory()->create([
            'title' => 'Pompes animées',
            'description' => 'Corps gainé, poitrine vers le sol.',
            'instructions' => ['Descends jusqu’aux coudes.', 'Pousse le sol pour revenir.'],
            'gif_path' => 'exercises/animated/pompes.webp',
            'image_path' => 'exercises/pompes.webp',
        ]);
        $plain = Exercise::factory()->create([
            'title' => 'Planche sans gif',
            'image_path' => 'exercises/planche.webp',
            'video_url' => 'https://www.youtube.com/watch?v=planche-demo',
        ]);
        $workout = Workout::factory()->create(['title' => 'HIIT test']);
        $workout->items()->create([
            'exercise_id' => $animated->id,
            'position' => 1,
            'sets' => 1,
            'reps' => 10,
            'rest_seconds' => 20,
        ]);
        $workout->items()->create([
            'exercise_id' => $plain->id,
            'position' => 2,
            'sets' => 1,
            'duration_seconds' => 30,
            'rest_seconds' => 15,
        ]);

        $assignment = app(MemberPlanAssigner::class)->assignWorkout(
            $member,
            $admin,
            $workout,
            [$plannedOn ?? now()->toDateString()],
            $loads ? [(string) $workout->items()->orderBy('position')->first()->id => 12] : [],
        );

        $item = $assignment->items()->first();
        $item->load('workout.items.exercise');

        $this->assertNotEmpty($item->uuid);

        return [$member, $item, $animated, $plain];
    }
}
