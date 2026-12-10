<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Client extends Model
{
    use HasFactory;

    protected $fillable = [
        'company_id',
        'name',
        'phone',
        'national_id',
        'job_title',
        'birth_date',
        'governorate',
        'personal_photo',
        'national_id_front',
        'national_id_back',
        'license_photo',
        'license_grade',
        'visa_duration',
        'delegate_id',
        'status',
        'passport_received',
        'passport_received_at',
        'passport_photo',
        'contract_signed',
        'contract_signed_at',
    ];

    protected $casts = [
        'birth_date' => 'date',
        'passport_received'    => 'boolean',
        'passport_received_at' => 'datetime',
        'contract_signed'      => 'boolean',
        'contract_signed_at'   => 'datetime',
    ];

    protected $appends = ['age'];

    protected function age(): Attribute
    {
        return Attribute::get(
            fn() => $this->birth_date?->age
        );
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function delegate(): BelongsTo
    {
        return $this->belongsTo(Delegate::class);
    }
    public function tests(): BelongsToMany
    {
        return $this->belongsToMany(Test::class, 'client_test')
            ->withPivot(['code', 'evaluation', 'notes'])
            ->withTimestamps();
    }
}
