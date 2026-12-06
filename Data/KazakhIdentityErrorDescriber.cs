using Microsoft.AspNetCore.Identity;

namespace StudentRegistry.Data;

/// <summary>
/// Identity қателерінің қазақша мәтіні. Әдепкі хабарлар ағылшынша еді
/// (T16 тесті: «Username '...' is already taken. Email '...' is already taken.»).
/// </summary>
public class KazakhIdentityErrorDescriber : IdentityErrorDescriber
{
    private const string EmailTaken = "Бұл email бұрыннан тіркелген. Басқа email жазыңыз немесе жүйеге кіріңіз.";

    public override IdentityError DuplicateEmail(string email) => new() { Code = nameof(DuplicateEmail), Description = EmailTaken };
    public override IdentityError DuplicateUserName(string userName) => new() { Code = nameof(DuplicateUserName), Description = EmailTaken };
    public override IdentityError InvalidEmail(string? email) => new() { Code = nameof(InvalidEmail), Description = "Email форматы қате." };
    public override IdentityError PasswordTooShort(int length) => new() { Code = nameof(PasswordTooShort), Description = $"Құпиясөз кемінде {length} таңба болуы керек." };
    public override IdentityError PasswordRequiresDigit() => new() { Code = nameof(PasswordRequiresDigit), Description = "Құпиясөзде кемінде бір сан болуы керек." };
    public override IdentityError PasswordRequiresUpper() => new() { Code = nameof(PasswordRequiresUpper), Description = "Құпиясөзде кемінде бір бас әріп болуы керек." };
    public override IdentityError PasswordRequiresLower() => new() { Code = nameof(PasswordRequiresLower), Description = "Құпиясөзде кемінде бір кіші әріп болуы керек." };
    public override IdentityError PasswordMismatch() => new() { Code = nameof(PasswordMismatch), Description = "Құпиясөз қате." };
}
