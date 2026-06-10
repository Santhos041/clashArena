from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime, date
import os

app = Flask(__name__)
CORS(app, origins="*")

MONGO_URI = os.environ.get('MONGO_URI', 'mongodb+srv://bde_project:Santhosh2003@capstone.m6v0vvp.mongodb.net/')
client = MongoClient(MONGO_URI)
db = client['study_dashboard']

users_col      = db['users']
todos_col      = db['todos']
challenges_col = db['challenges']
achievements_col = db['achievements']


# ─── Helpers ──────────────────────────────────────────────────────────────────

def serialize(doc):
    if doc is None:
        return None
    doc['_id'] = str(doc['_id'])
    if 'last_active' in doc and isinstance(doc['last_active'], datetime):
        doc['last_active'] = doc['last_active'].isoformat()
    if 'created_at' in doc and isinstance(doc['created_at'], datetime):
        doc['created_at'] = doc['created_at'].isoformat()
    return doc


def get_multiplier(streak_days):
    if streak_days >= 7:
        return 1.5
    if streak_days >= 3:
        return 1.2
    return 1.0


def update_streak(user):
    today = date.today().isoformat()
    last = user.get('last_active')
    if last:
        if isinstance(last, datetime):
            last = last.date().isoformat()
        elif hasattr(last, 'isoformat'):
            last = last.isoformat()
        else:
            last = str(last)[:10]

    if last == today:
        return user

    if last:
        from datetime import timedelta
        last_date = date.fromisoformat(last)
        today_date = date.today()
        diff = (today_date - last_date).days
        if diff == 1:
            user['streak_days'] = user.get('streak_days', 0) + 1
        else:
            user['streak_days'] = 1
    else:
        user['streak_days'] = 1

    user['last_active'] = today
    return user


def check_underdog_bonus(user, other_user):
    if not other_user:
        return False
    gap = other_user.get('total_points', 0) - user.get('total_points', 0)
    return gap > 20


# ─── Seed default users if empty ──────────────────────────────────────────────

def seed_users():
    if users_col.count_documents({}) == 0:
        users_col.insert_many([
            {
                'username': 'Player 1',
                'avatar': '🦁',
                'total_points': 0,
                'dsa_count': 0,
                'sql_count': 0,
                'streak_days': 0,
                'last_active': None
            },
            {
                'username': 'Player 2',
                'avatar': '🐯',
                'total_points': 0,
                'dsa_count': 0,
                'sql_count': 0,
                'streak_days': 0,
                'last_active': None
            }
        ])


# ─── User Routes ──────────────────────────────────────────────────────────────

@app.route('/api/users', methods=['GET'])
def get_users():
    users = [serialize(u) for u in users_col.find()]
    return jsonify(users)


@app.route('/api/users/<user_id>', methods=['PUT'])
def update_user(user_id):
    data = request.json
    allowed = ['username', 'avatar']
    update = {k: v for k, v in data.items() if k in allowed}
    users_col.update_one({'_id': ObjectId(user_id)}, {'$set': update})
    user = serialize(users_col.find_one({'_id': ObjectId(user_id)}))
    return jsonify(user)


@app.route('/api/users/<user_id>/increment', methods=['POST'])
def increment(user_id):
    data = request.json
    category = data.get('category')  # 'dsa' or 'sql'
    if category not in ('dsa', 'sql'):
        return jsonify({'error': 'Invalid category'}), 400

    user = users_col.find_one({'_id': ObjectId(user_id)})
    other = users_col.find_one({'_id': {'$ne': ObjectId(user_id)}})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    user = update_streak(user)
    multiplier = get_multiplier(user['streak_days'])
    points = round(1 * multiplier)
    if check_underdog_bonus(user, other):
        points += 2

    field = 'dsa_count' if category == 'dsa' else 'sql_count'
    users_col.update_one(
        {'_id': ObjectId(user_id)},
        {
            '$inc': {field: 1, 'total_points': points},
            '$set': {'streak_days': user['streak_days'], 'last_active': user['last_active']}
        }
    )

    updated = serialize(users_col.find_one({'_id': ObjectId(user_id)}))
    _check_and_award_achievements(user_id)
    return jsonify({'user': updated, 'points_awarded': points, 'multiplier': multiplier})


# ─── Todo Routes ──────────────────────────────────────────────────────────────

FIXED_TODOS = [
    {'_id': 'fixed_1', 'title': 'Solve 1 DSA problem', 'category': 'Fixed Daily', 'points_value': 5},
    {'_id': 'fixed_2', 'title': 'Write 3 SQL queries', 'category': 'Fixed Daily', 'points_value': 5},
    {'_id': 'fixed_3', 'title': "Review yesterday's notes", 'category': 'Fixed Daily', 'points_value': 5},
]


@app.route('/api/todos', methods=['GET'])
def get_todos():
    today = date.today().isoformat()
    custom = [serialize(t) for t in todos_col.find({'day': today})]

    result = []
    for ft in FIXED_TODOS:
        existing = todos_col.find_one({'fixed_id': ft['_id'], 'day': today})
        if existing:
            doc = serialize(existing)
        else:
            doc = {
                '_id': ft['_id'],
                'title': ft['title'],
                'category': ft['category'],
                'points_value': ft['points_value'],
                'day': today,
                'completed_by_users': {},
                'is_fixed': True
            }
        result.append(doc)

    custom_todos = [t for t in custom if not t.get('is_fixed')]
    return jsonify(result + custom_todos)


@app.route('/api/todos', methods=['POST'])
def create_todo():
    data = request.json
    today = date.today().isoformat()
    todo = {
        'title': data['title'],
        'category': 'Custom',
        'created_by': data.get('created_by', ''),
        'points_value': data.get('points_value', 5),
        'day': today,
        'completed_by_users': {},
        'created_at': datetime.utcnow()
    }
    result = todos_col.insert_one(todo)
    todo['_id'] = str(result.inserted_id)
    todo['created_at'] = todo['created_at'].isoformat()
    return jsonify(todo), 201


@app.route('/api/todos/<todo_id>/complete', methods=['POST'])
def complete_todo(todo_id):
    data = request.json
    user_id = data.get('user_id')
    user = users_col.find_one({'_id': ObjectId(user_id)})
    other = users_col.find_one({'_id': {'$ne': ObjectId(user_id)}})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    today = date.today().isoformat()
    is_fixed = todo_id.startswith('fixed_')

    if is_fixed:
        fixed_data = next((f for f in FIXED_TODOS if f['_id'] == todo_id), None)
        if not fixed_data:
            return jsonify({'error': 'Fixed todo not found'}), 404
        existing = todos_col.find_one({'fixed_id': todo_id, 'day': today})
        if not existing:
            doc = {
                'fixed_id': todo_id,
                'title': fixed_data['title'],
                'category': 'Fixed Daily',
                'points_value': fixed_data['points_value'],
                'day': today,
                'completed_by_users': {},
                'is_fixed': True
            }
            todos_col.insert_one(doc)
            existing = todos_col.find_one({'fixed_id': todo_id, 'day': today})
        todo_doc = existing
    else:
        todo_doc = todos_col.find_one({'_id': ObjectId(todo_id)})
        if not todo_doc:
            return jsonify({'error': 'Todo not found'}), 404

    completed_by = todo_doc.get('completed_by_users', {})
    if user_id in completed_by:
        return jsonify({'error': 'Already completed'}), 400

    user = update_streak(user)
    multiplier = get_multiplier(user['streak_days'])
    points = round(todo_doc['points_value'] * multiplier)
    if check_underdog_bonus(user, other):
        points += 2

    todos_col.update_one(
        {'_id': todo_doc['_id']},
        {'$set': {f'completed_by_users.{user_id}': {'username': user['username'], 'completed_at': today}}}
    )
    users_col.update_one(
        {'_id': ObjectId(user_id)},
        {
            '$inc': {'total_points': points},
            '$set': {'streak_days': user['streak_days'], 'last_active': user['last_active']}
        }
    )

    return jsonify({'points_awarded': points, 'multiplier': multiplier})


# ─── Challenge Routes ─────────────────────────────────────────────────────────

@app.route('/api/challenges', methods=['GET'])
def get_challenges():
    challenges = [serialize(c) for c in challenges_col.find().sort('created_at', -1)]
    return jsonify(challenges)


@app.route('/api/challenges', methods=['POST'])
def create_challenge():
    """Challenger issues a duel to the opponent."""
    data = request.json
    challenger_id = data.get('challenger_id')
    opponent_id   = data.get('opponent_id')
    category      = data.get('category')       # 'dsa' | 'sql' | 'total'
    wager         = int(data.get('wager', 10))
    duration_hrs  = int(data.get('duration_hrs', 24))
    description   = data.get('description', '')

    challenger = users_col.find_one({'_id': ObjectId(challenger_id)})
    opponent   = users_col.find_one({'_id': ObjectId(opponent_id)})
    if not challenger or not opponent:
        return jsonify({'error': 'User not found'}), 404
    if challenger.get('total_points', 0) < wager:
        return jsonify({'error': 'Not enough points to wager'}), 400
    if category not in ('dsa', 'sql', 'total'):
        return jsonify({'error': 'Invalid category'}), 400

    # Snapshot starting counts for fair delta comparison
    snap_field = f'{category}_count' if category != 'total' else None
    challenger_start = challenger.get(f'{category}_count', 0) if snap_field else challenger.get('total_points', 0)
    opponent_start   = opponent.get(f'{category}_count', 0)   if snap_field else opponent.get('total_points', 0)

    from datetime import timedelta
    now = datetime.utcnow()
    challenge = {
        'challenger_id':    challenger_id,
        'challenger_name':  challenger['username'],
        'challenger_avatar':challenger['avatar'],
        'opponent_id':      opponent_id,
        'opponent_name':    opponent['username'],
        'opponent_avatar':  opponent['avatar'],
        'category':         category,
        'wager':            wager,
        'duration_hrs':     duration_hrs,
        'description':      description,
        'status':           'pending',   # pending | active | completed | declined
        'challenger_start': challenger_start,
        'opponent_start':   opponent_start,
        'challenger_end':   None,
        'opponent_end':     None,
        'winner_id':        None,
        'created_at':       now,
        'accepted_at':      None,
        'expires_at':       None,
        'result_declared':  False,
    }
    result = challenges_col.insert_one(challenge)
    challenge['_id'] = str(result.inserted_id)
    challenge['created_at'] = challenge['created_at'].isoformat()
    return jsonify(challenge), 201


@app.route('/api/challenges/<challenge_id>/respond', methods=['POST'])
def respond_challenge(challenge_id):
    """Opponent accepts or declines."""
    data   = request.json
    action = data.get('action')  # 'accept' | 'decline'
    challenge = challenges_col.find_one({'_id': ObjectId(challenge_id)})
    if not challenge:
        return jsonify({'error': 'Challenge not found'}), 404
    if challenge['status'] != 'pending':
        return jsonify({'error': 'Challenge is no longer pending'}), 400

    if action == 'decline':
        challenges_col.update_one({'_id': ObjectId(challenge_id)}, {'$set': {'status': 'declined'}})
        return jsonify({'status': 'declined'})

    if action == 'accept':
        from datetime import timedelta
        now = datetime.utcnow()
        # Re-snapshot at accept time for fairness
        challenger = users_col.find_one({'_id': ObjectId(challenge['challenger_id'])})
        opponent   = users_col.find_one({'_id': ObjectId(challenge['opponent_id'])})
        cat = challenge['category']
        snap_field = f'{cat}_count' if cat != 'total' else None
        ch_start = challenger.get(snap_field, 0) if snap_field else challenger.get('total_points', 0)
        op_start = opponent.get(snap_field, 0)   if snap_field else opponent.get('total_points', 0)
        expires  = now + timedelta(hours=challenge['duration_hrs'])

        challenges_col.update_one({'_id': ObjectId(challenge_id)}, {'$set': {
            'status':          'active',
            'accepted_at':     now.isoformat(),
            'expires_at':      expires.isoformat(),
            'challenger_start': ch_start,
            'opponent_start':   op_start,
        }})
        return jsonify({'status': 'active', 'expires_at': expires.isoformat()})

    return jsonify({'error': 'Invalid action'}), 400


@app.route('/api/challenges/<challenge_id>/resolve', methods=['POST'])
def resolve_challenge(challenge_id):
    """Manually resolve or auto-resolve an expired challenge."""
    challenge = challenges_col.find_one({'_id': ObjectId(challenge_id)})
    if not challenge:
        return jsonify({'error': 'Challenge not found'}), 404
    if challenge['status'] != 'active':
        return jsonify({'error': 'Challenge not active'}), 400
    if challenge.get('result_declared'):
        return jsonify({'error': 'Already resolved'}), 400

    cat = challenge['category']
    snap_field = f'{cat}_count' if cat != 'total' else None

    challenger = users_col.find_one({'_id': ObjectId(challenge['challenger_id'])})
    opponent   = users_col.find_one({'_id': ObjectId(challenge['opponent_id'])})

    ch_now = challenger.get(snap_field, 0) if snap_field else challenger.get('total_points', 0)
    op_now = opponent.get(snap_field, 0)   if snap_field else opponent.get('total_points', 0)

    ch_delta = ch_now - challenge['challenger_start']
    op_delta = op_now - challenge['opponent_start']

    wager = challenge['wager']
    if ch_delta > op_delta:
        winner_id, loser_id = challenge['challenger_id'], challenge['opponent_id']
    elif op_delta > ch_delta:
        winner_id, loser_id = challenge['opponent_id'], challenge['challenger_id']
    else:
        # Tie — no transfer
        challenges_col.update_one({'_id': ObjectId(challenge_id)}, {'$set': {
            'status': 'completed', 'winner_id': None,
            'result_declared': True,
            'challenger_end': ch_delta, 'opponent_end': op_delta,
        }})
        return jsonify({'result': 'tie', 'ch_delta': ch_delta, 'op_delta': op_delta})

    # Transfer points
    users_col.update_one({'_id': ObjectId(winner_id)}, {'$inc': {'total_points':  wager}})
    users_col.update_one({'_id': ObjectId(loser_id)},  {'$inc': {'total_points': -wager}})

    challenges_col.update_one({'_id': ObjectId(challenge_id)}, {'$set': {
        'status': 'completed', 'winner_id': winner_id,
        'result_declared': True,
        'challenger_end': ch_delta, 'opponent_end': op_delta,
    }})

    # Check achievements after challenge resolution
    _check_and_award_achievements(winner_id)
    _check_and_award_achievements(loser_id)

    return jsonify({'result': 'winner', 'winner_id': winner_id, 'wager': wager,
                    'ch_delta': ch_delta, 'op_delta': op_delta})


# ─── Achievement Routes ───────────────────────────────────────────────────────

ACHIEVEMENT_DEFS = [
    # Milestone
    {'id': 'dsa_10',       'title': 'Ten Down',         'desc': 'Solve 10 DSA problems',          'emoji': '🏅', 'tier': 'bronze', 'check': lambda u, o, ch: u.get('dsa_count', 0) >= 10},
    {'id': 'dsa_50',       'title': 'Half Century',     'desc': 'Solve 50 DSA problems',          'emoji': '🥈', 'tier': 'silver', 'check': lambda u, o, ch: u.get('dsa_count', 0) >= 50},
    {'id': 'dsa_100',      'title': 'Centurion',        'desc': 'Solve 100 DSA problems',         'emoji': '🥇', 'tier': 'gold',   'check': lambda u, o, ch: u.get('dsa_count', 0) >= 100},
    {'id': 'sql_10',       'title': 'Query Curious',    'desc': 'Write 10 SQL queries',           'emoji': '🔍', 'tier': 'bronze', 'check': lambda u, o, ch: u.get('sql_count', 0) >= 10},
    {'id': 'sql_50',       'title': 'Data Dealer',      'desc': 'Write 50 SQL queries',           'emoji': '💾', 'tier': 'silver', 'check': lambda u, o, ch: u.get('sql_count', 0) >= 50},
    {'id': 'sql_100',      'title': 'SQL Sorcerer',     'desc': 'Write 100 SQL queries',          'emoji': '🔮', 'tier': 'gold',   'check': lambda u, o, ch: u.get('sql_count', 0) >= 100},
    # Streak
    {'id': 'streak_3',     'title': 'On Fire',          'desc': 'Maintain a 3-day streak',        'emoji': '🔥', 'tier': 'bronze', 'check': lambda u, o, ch: u.get('streak_days', 0) >= 3},
    {'id': 'streak_7',     'title': 'Week Warrior',     'desc': 'Maintain a 7-day streak',        'emoji': '⚡', 'tier': 'silver', 'check': lambda u, o, ch: u.get('streak_days', 0) >= 7},
    {'id': 'streak_30',    'title': 'Unstoppable',      'desc': 'Maintain a 30-day streak',       'emoji': '🌪️', 'tier': 'gold',   'check': lambda u, o, ch: u.get('streak_days', 0) >= 30},
    # Points
    {'id': 'pts_100',      'title': 'Century Club',     'desc': 'Earn 100 total points',          'emoji': '💯', 'tier': 'bronze', 'check': lambda u, o, ch: u.get('total_points', 0) >= 100},
    {'id': 'pts_500',      'title': 'Point Hoarder',    'desc': 'Earn 500 total points',          'emoji': '💰', 'tier': 'silver', 'check': lambda u, o, ch: u.get('total_points', 0) >= 500},
    {'id': 'pts_1000',     'title': 'Mogul',            'desc': 'Earn 1000 total points',         'emoji': '👑', 'tier': 'gold',   'check': lambda u, o, ch: u.get('total_points', 0) >= 1000},
    # Rivalry
    {'id': 'dominator',    'title': 'Dominator',        'desc': 'Lead rival by 50+ points',       'emoji': '😤', 'tier': 'silver', 'check': lambda u, o, ch: (u.get('total_points', 0) - o.get('total_points', 0)) >= 50},
    {'id': 'comeback',     'title': 'Comeback Kid',     'desc': 'Overtake after being 20 behind', 'emoji': '🔄', 'tier': 'gold',   'check': lambda u, o, ch: False},  # handled specially
    # Challenges
    {'id': 'first_duel',   'title': 'First Blood',      'desc': 'Win your first challenge',       'emoji': '⚔️', 'tier': 'bronze', 'check': lambda u, o, ch: sum(1 for c in ch if c.get('winner_id') == u.get('_id') or c.get('winner_id') == str(u.get('_id'))) >= 1},
    {'id': 'duel_3',       'title': 'Duel Master',      'desc': 'Win 3 challenges',               'emoji': '🗡️', 'tier': 'silver', 'check': lambda u, o, ch: sum(1 for c in ch if c.get('winner_id') == u.get('_id') or c.get('winner_id') == str(u.get('_id'))) >= 3},
    {'id': 'duel_5',       'title': 'Warlord',          'desc': 'Win 5 challenges',               'emoji': '🏆', 'tier': 'gold',   'check': lambda u, o, ch: sum(1 for c in ch if c.get('winner_id') == u.get('_id') or c.get('winner_id') == str(u.get('_id'))) >= 5},
    # Combined
    {'id': 'balanced',     'title': 'Full Stack Grinder','desc': 'Have 20+ in both DSA and SQL',  'emoji': '⚖️', 'tier': 'silver', 'check': lambda u, o, ch: u.get('dsa_count', 0) >= 20 and u.get('sql_count', 0) >= 20},
    {'id': 'speed_demon',  'title': 'Speed Demon',      'desc': 'Do 10 increments in one day',    'emoji': '💨', 'tier': 'gold',   'check': lambda u, o, ch: False},  # tracked separately
    {'id': 'big_bettor',   'title': 'High Roller',      'desc': 'Wager 50+ points in a challenge','emoji': '🎰', 'tier': 'gold',   'check': lambda u, o, ch: any(c.get('wager', 0) >= 50 and (c.get('challenger_id') == str(u.get('_id')) or c.get('opponent_id') == str(u.get('_id'))) for c in ch)},
]


def _check_and_award_achievements(user_id):
    user  = users_col.find_one({'_id': ObjectId(user_id)})
    other = users_col.find_one({'_id': {'$ne': ObjectId(user_id)}})
    if not user:
        return []
    completed_challenges = list(challenges_col.find({'status': 'completed'}))
    existing = {a['achievement_id'] for a in achievements_col.find({'user_id': str(user_id)})}
    newly_unlocked = []

    uid = str(user['_id'])
    for ach in ACHIEVEMENT_DEFS:
        if ach['id'] in existing:
            continue
        try:
            if ach['check'](user, other or {}, completed_challenges):
                achievements_col.insert_one({
                    'user_id':        uid,
                    'achievement_id': ach['id'],
                    'title':          ach['title'],
                    'desc':           ach['desc'],
                    'emoji':          ach['emoji'],
                    'tier':           ach['tier'],
                    'unlocked_at':    datetime.utcnow().isoformat(),
                })
                newly_unlocked.append(ach['id'])
        except Exception:
            pass
    return newly_unlocked


@app.route('/api/achievements', methods=['GET'])
def get_achievements():
    all_ach = [serialize(a) for a in achievements_col.find()]
    return jsonify(all_ach)


@app.route('/api/achievements/check/<user_id>', methods=['POST'])
def check_achievements(user_id):
    newly = _check_and_award_achievements(user_id)
    return jsonify({'newly_unlocked': newly})


@app.route('/api/achievements/definitions', methods=['GET'])
def get_achievement_defs():
    defs = [{'id': a['id'], 'title': a['title'], 'desc': a['desc'],
             'emoji': a['emoji'], 'tier': a['tier']} for a in ACHIEVEMENT_DEFS]
    return jsonify(defs)


# ─── Main ─────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    seed_users()
    app.run(host='0.0.0.0', port=5000, debug=True)