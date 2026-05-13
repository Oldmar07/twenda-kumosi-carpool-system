<?php
/**
 * TWENDA KUMOSI - Controller de Avaliações
 * controllers/RatingController.php
 */

require_once __DIR__ . '/../repositories/UserRepository.php';
require_once __DIR__ . '/../services/RatingService.php';

class RatingController
{
    private RatingService $ratingService;

    public function __construct()
    {
        $this->ratingService = new RatingService(new UserRepository());
    }

    // ── POST /ratings ─────────────────────────────────────────
    public function store(): void
    {
        $user = AuthMiddleware::user();
        $data = Sanitizer::requestBody();

        $validator = Validator::make($data, [
            'trip_uuid' => 'required',
            'rated_uuid'=> 'required',
            'score'     => 'required|integer|min_val:1|max_val:5',
            'comment'   => 'max:500',
        ]);
        if ($validator->fails()) Response::unprocessable($validator->errors());

        $rating = $this->ratingService->create($user, $data);
        Response::created($rating, __('ratings.created'));
    }

    // ── GET /ratings/{user_uuid} ──────────────────────────────
    public function userRatings(string $userUuid): void
    {
        $page   = Paginator::parse();
        $result = $this->ratingService->forUser($userUuid, $page['per_page'], $page['offset']);
        Response::paginated($result['data'], Paginator::meta($result['total'], $page['page'], $page['per_page']));
    }
}
