from gltest import get_contract_factory
from gltest.assertions import tx_execution_succeeded

FORMS = {
    "LEGAL_CLAUSE",
    "CHILDRENS_STORY",
    "TECHNICAL_SPEC",
    "HAIKU",
    "PRESS_RELEASE",
    "PLAIN_LANGUAGE",
    "MARKETING_PITCH",
    "ACADEMIC_ABSTRACT",
}


def test_transmute_consensus():
    factory = get_contract_factory("Alembic")
    contract = factory.deploy(args=[])  # deployer becomes owner

    # The picker is fed from chain: the closed FORMS set must round-trip.
    forms = contract.get_forms(args=[]).call()
    assert set(forms) == FORMS

    # Charge a vessel: a dense legal sentence, transmuted into PLAIN_LANGUAGE.
    source = (
        "Notwithstanding any provision herein to the contrary, the Lessee shall "
        "indemnify and hold harmless the Lessor from any and all liabilities "
        "arising out of or in connection with the Lessee's use of the premises."
    )
    target_form = "PLAIN_LANGUAGE"
    rc_charge = contract.charge(args=[source, target_form]).transact()
    assert tx_execution_succeeded(rc_charge)

    vessels = contract.get_vessels(args=[0]).call()
    assert len(vessels) == 1
    vid = vessels[0]["id"]
    assert vid == "vessel-0"
    assert vessels[0]["status"] == "CHARGED"
    assert vessels[0]["form"] == "PLAIN_LANGUAGE"
    assert int(vessels[0]["fidelity"]) == 0
    assert vessels[0]["output"] == ""

    # The AI consensus write: the Alchemist transmutes the source into the form.
    rc_transmute = contract.transmute(args=[vid]).transact()
    assert tx_execution_succeeded(rc_transmute)

    record = contract.get_vessel(args=[vid]).call()
    assert record["status"] == "TRANSMUTED"
    assert record["form"] == "PLAIN_LANGUAGE"

    fidelity = int(record["fidelity"])
    assert 0 <= fidelity <= 100

    output = record["output"]
    assert isinstance(output, str)
    assert 0 < len(output) <= 800

    shift_note = record["shift_note"]
    assert isinstance(shift_note, str)
    assert len(shift_note) <= 200

    stats = contract.get_stats(args=[]).call()
    assert int(stats["vessels"]) == 1
    assert int(stats["transmuted"]) == 1
